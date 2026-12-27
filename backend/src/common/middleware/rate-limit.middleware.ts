import { Request, Response, NextFunction } from 'express';

interface Bucket {
  count: number;
  resetAt: number;
}

interface LimitPolicy {
  name: string;
  windowMs: number;
  max: number;
}

function envInt(name: string, fallback: number): number {
  const raw = Number(process.env[name]);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : fallback;
}

/**
 * Shared college Wi-Fi-friendly configurable rate limiter (Phase 0.6).
 * Uses IP + identifier keying on auth endpoints so hundreds of students behind
 * one campus NAT IP can log in without blocking legitimate traffic.
 */
export function createRateLimitMiddleware() {
  const buckets = new Map<string, Bucket>();
  const policies: Record<string, LimitPolicy> = {
    login: { name: 'login', windowMs: 15 * 60_000, max: envInt('RATE_LIMIT_LOGIN_MAX', 30) },
    reset: { name: 'reset', windowMs: 15 * 60_000, max: envInt('RATE_LIMIT_RESET_MAX', 15) },
    activate: { name: 'activate', windowMs: 15 * 60_000, max: envInt('RATE_LIMIT_ACTIVATE_MAX', 20) },
    chatbot: { name: 'chatbot', windowMs: 60_000, max: envInt('RATE_LIMIT_CHATBOT_MAX', 60) },
    upload: { name: 'upload', windowMs: 15 * 60_000, max: envInt('RATE_LIMIT_UPLOAD_MAX', 40) },
    admin: { name: 'admin', windowMs: 60_000, max: envInt('RATE_LIMIT_ADMIN_MAX', 120) },
    general: { name: 'general', windowMs: 60_000, max: envInt('RATE_LIMIT_GENERAL_MAX', 600) },
  };

  // Periodic stale bucket cleanup (unref so it never blocks graceful shutdown / tests)
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [k, b] of buckets.entries()) {
      if (b.resetAt <= now) buckets.delete(k);
    }
  }, 60_000);
  if (typeof timer.unref === 'function') timer.unref();

  return (req: Request, res: Response, next: NextFunction) => {
    if (req.method === 'OPTIONS' || req.path === '/health' || req.path === '/api/health' || req.path === '/api/health/db' || req.path === '/health/db') {
      return next();
    }

    const p = req.path.toLowerCase();
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();

    let policy = policies.general;
    let keyScope = ip;

    if (p.endsWith('/auth/login')) {
      policy = policies.login;
      const ident = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase().slice(0, 64) : '';
      keyScope = `${ip}:${ident || 'anon'}`;
    } else if (p.includes('/auth/forgot-password') || p.includes('/auth/reset-password')) {
      policy = policies.reset;
    } else if (p.includes('/auth/activate')) {
      policy = policies.activate;
    } else if (p.includes('/chatbot/')) {
      policy = policies.chatbot;
    } else if (p.includes('/upload') || p.includes('/proof') || p.includes('/document')) {
      if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
        policy = policies.upload;
      }
    } else if (p.startsWith('/api/admin/') || p.includes('/admin/backups') || p.includes('/roles')) {
      policy = policies.admin;
    }

    const key = `${policy.name}:${keyScope}`;
    const now = Date.now();
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + policy.windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;

    const remaining = Math.max(0, policy.max - bucket.count);
    res.setHeader('X-RateLimit-Limit', String(policy.max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));

    if (bucket.count > policy.max) {
      const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        success: false,
        statusCode: 429,
        message: 'Too many requests. Please wait before trying again.',
        retryAfterSeconds: retryAfterSec,
        requestId: (req as any).requestId || null,
        timestamp: new Date().toISOString(),
      });
    }

    next();
  };
}

