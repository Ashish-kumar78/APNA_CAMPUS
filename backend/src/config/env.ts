import dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

// Look for .env across multiple possible working directories
const candidatePaths = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), 'backend', '.env'),
  path.resolve(__dirname, '..', '..', '.env'),
  path.resolve(__dirname, '..', '..', '..', '.env'),
];

for (const candidate of candidatePaths) {
  if (fs.existsSync(candidate)) {
    dotenv.config({ path: candidate });
    break;
  }
}

export function getRequiredJwtSecret(): string {
  const secret = (process.env.JWT_SECRET || '').trim();
  if (!secret) {
    throw new Error(
      'CRITICAL CONFIG ERROR: JWT_SECRET environment variable is required and must not be empty.',
    );
  }
  if (process.env.NODE_ENV === 'production' && secret.length < 32) {
    throw new Error(
      'CRITICAL CONFIG ERROR: JWT_SECRET must be at least 32 characters in production.',
    );
  }
  return secret;
}

export function getJwtExpiresIn(): string {
  const configured = (process.env.JWT_EXPIRES_IN || '').trim();
  return configured || '8h';
}

export function getRequiredDynamicQrSecret(): string {
  const secret = (process.env.DYNAMIC_QR_SECRET || '').trim();
  if (!secret) {
    throw new Error(
      'CRITICAL CONFIG ERROR: DYNAMIC_QR_SECRET environment variable is required and must not be empty.',
    );
  }
  if (process.env.NODE_ENV === 'production' && secret.length < 32) {
    throw new Error(
      'CRITICAL CONFIG ERROR: DYNAMIC_QR_SECRET must be at least 32 characters in production.',
    );
  }
  return secret;
}

export function validateAuthConfig(): void {
  // Always fail fast on missing JWT_SECRET at startup
  getRequiredJwtSecret();
  if (process.env.NODE_ENV === 'production') {
    getRequiredDynamicQrSecret();
  }
}

export const env = {
  port: Number(process.env.PORT || 4000),
  get jwtSecret(): string {
    return getRequiredJwtSecret();
  },
  get jwtExpiresIn(): string {
    return getJwtExpiresIn();
  },
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL,
};
