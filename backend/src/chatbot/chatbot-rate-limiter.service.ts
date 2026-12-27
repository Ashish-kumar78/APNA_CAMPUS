import { Injectable, HttpException, HttpStatus } from '@nestjs/common';

interface BucketEntry {
  timestamps: number[];
}

/**
 * In-memory per-user sliding-window rate limiter for the AI Chatbot endpoint.
 * Configurable via CHATBOT_RATE_LIMIT_MAX (default 20) and
 * CHATBOT_RATE_LIMIT_WINDOW_MS (default 60000 ms).
 */
@Injectable()
export class ChatbotRateLimiterService {
  private readonly buckets = new Map<string, BucketEntry>();
  private lastCleanup = Date.now();

  getMaxRequests(): number {
    const parsed = Number(process.env.CHATBOT_RATE_LIMIT_MAX || 20);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 20;
  }

  getWindowMs(): number {
    const parsed = Number(process.env.CHATBOT_RATE_LIMIT_WINDOW_MS || 60000);
    return Number.isFinite(parsed) && parsed >= 1000 ? Math.floor(parsed) : 60000;
  }

  assertAllowed(userId: string): void {
    const key = String(userId || '').trim();
    if (!key) return;

    const now = Date.now();
    const maxRequests = this.getMaxRequests();
    const windowMs = this.getWindowMs();
    const cutoff = now - windowMs;

    // Periodic pruning of expired buckets
    if (now - this.lastCleanup > windowMs) {
      for (const [bKey, entry] of this.buckets.entries()) {
        const active = entry.timestamps.filter((t) => t > cutoff);
        if (active.length === 0) {
          this.buckets.delete(bKey);
        } else {
          entry.timestamps = active;
        }
      }
      this.lastCleanup = now;
    }

    const existing = this.buckets.get(key) || { timestamps: [] };
    existing.timestamps = existing.timestamps.filter((t) => t > cutoff);

    if (existing.timestamps.length >= maxRequests) {
      throw new HttpException(
        'Too many chatbot requests. Please wait a moment before trying again.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    existing.timestamps.push(now);
    this.buckets.set(key, existing);
  }

  reset(): void {
    this.buckets.clear();
  }
}

