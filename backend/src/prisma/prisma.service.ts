import { Injectable, OnModuleInit, OnModuleDestroy, Logger, ServiceUnavailableException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

const TRANSIENT_ERROR_PATTERNS = [
  'Server has closed the connection',
  "Can't reach database server",
  'Connection closed',
  'Connection reset',
  'ECONNRESET',
  'ETIMEDOUT',
  'P1001',
  'P1002',
  'P1017',
];

function isTransientDbError(err: any): boolean {
  const code = String(err?.code || '');
  const msg = String(err?.message || '');
  return TRANSIENT_ERROR_PATTERNS.some((p) => code.includes(p) || msg.includes(p));
}

function redactDbError(err: any): string {
  return String(err?.message || 'Database connection error')
    .replace(/postgres(ql)?:\/\/[^\s'"]+/gi, '[REDACTED_DB_URL]')
    .slice(0, 240);
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private connected = false;

  async onModuleInit() {
    const maxRetries = 8;
    let attempt = 0;

    while (attempt < maxRetries) {
      try {
        attempt++;
        if (attempt > 1) {
          this.logger.log(`Retrying database connection (attempt ${attempt}/${maxRetries})...`);
        }
        await this.$connect();
        await this.$queryRaw`SELECT 1`;
        this.connected = true;
        this.logger.log('PostgreSQL Database connected and verified via Prisma.');
        return;
      } catch (error) {
        this.connected = false;
        if (attempt >= maxRetries) {
          this.logger.error(`Could not connect to PostgreSQL after ${maxRetries} attempts.`);
          this.logger.error(redactDbError(error));
          this.logger.warn('HTTP server continuing so liveness/readiness checks can report status.');
          return;
        }
        const delayMs = Math.min(2000 * Math.pow(1.5, attempt - 1), 10000);
        this.logger.warn(`Database connection attempt ${attempt} failed. Retrying in ${(delayMs / 1000).toFixed(1)}s...`);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  async onModuleDestroy() {
    this.connected = false;
    await this.$disconnect();
    this.logger.log('PostgreSQL Database disconnected cleanly.');
  }

  /**
   * Live database readiness probe (no credentials or internal details exposed).
   */
  async checkReadiness(): Promise<{ ready: boolean; latencyMs: number; error?: string }> {
    const started = Date.now();
    try {
      await this.$queryRaw`SELECT 1`;
      this.connected = true;
      return { ready: true, latencyMs: Date.now() - started };
    } catch (err) {
      this.connected = false;
      return { ready: false, latencyMs: Date.now() - started, error: 'Database unavailable' };
    }
  }

  isConnected(): boolean {
    return this.connected;
  }

  /**
   * Controlled retry strictly for IDEMPOTENT READ operations on transient P1001/P1002/P1017 drops.
   * NEVER wrap non-idempotent writes (CREATE/UPDATE/DELETE) in blind retries.
   */
  async executeReadWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
    let lastError: any;
    for (let i = 0; i <= maxRetries; i++) {
      try {
        return await fn();
      } catch (err: any) {
        lastError = err;
        if (isTransientDbError(err) && i < maxRetries) {
          this.connected = false;
          this.logger.warn(`Transient DB read error (attempt ${i + 1}/${maxRetries}); reconnecting...`);
          try {
            await this.$disconnect();
            await this.$connect();
            this.connected = true;
          } catch {
            // next loop iteration will handle retry or final failure
          }
          await new Promise((r) => setTimeout(r, 600 * (i + 1)));
          continue;
        }
        if (isTransientDbError(err)) {
          throw new ServiceUnavailableException('Database temporarily unavailable. Please retry shortly.');
        }
        throw err;
      }
    }
    throw new ServiceUnavailableException('Database temporarily unavailable. Please retry shortly.');
  }

  /**
   * @deprecated Use executeReadWithRetry() for safe reads. Writes are NOT retried automatically.
   */
  async executeWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
    return this.executeReadWithRetry(fn, maxRetries);
  }
}

