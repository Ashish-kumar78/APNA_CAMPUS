import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const SENSITIVE_KEY_PATTERN =
  /(password|passhash|token|secret|jwt|apikey|api_key|authorization|cookie|credential|otp|cvv|cardnumber|aadhaar|pan)/i;

export function sanitizeAuditPayload(input: unknown): unknown {
  if (input === null || input === undefined) return input;
  if (typeof input === 'string' || typeof input === 'number' || typeof input === 'boolean') {
    return input;
  }
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeAuditPayload(item));
  }
  if (typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        out[key] = '[REDACTED]';
      } else {
        out[key] = sanitizeAuditPayload(val);
      }
    }
    return out;
  }
  return '[UNSERIALIZABLE]';
}

export interface AuditLogInput {
  actorId?: string;
  actorName?: string;
  actorRole?: string;
  action: string;
  module: string;
  target?: string;
  details?: string;
  oldValue?: unknown;
  newValue?: unknown;
  status?: 'SUCCESS' | 'DENIED' | 'FAILED';
  ipAddress?: string;
}

@Injectable()
export class AuditLoggerService {
  private readonly logger = new Logger(AuditLoggerService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(entry: AuditLogInput): Promise<void> {
    const safeOld = entry.oldValue !== undefined ? JSON.stringify(sanitizeAuditPayload(entry.oldValue)) : null;
    const safeNew = entry.newValue !== undefined ? JSON.stringify(sanitizeAuditPayload(entry.newValue)) : null;
    const safeDetails = String(entry.details || entry.action).slice(0, 1000);

    try {
      await this.prisma.auditLog.create({
        data: {
          user: entry.actorName || entry.actorId || 'SYSTEM',
          role: entry.actorRole || 'SYSTEM',
          action: `${entry.module}:${entry.action}`,
          target: entry.target || null,
          oldValue: safeOld,
          newValue: safeNew,
          ipAddress: entry.ipAddress || null,
          status: entry.status || 'SUCCESS',
          changedAt: new Date().toISOString(),
          reason: safeDetails,
        },
      });
    } catch (err: any) {
      this.logger.warn(`AuditLog persistence skipped (${entry.action}): ${err?.message}`);
    }
  }
}

