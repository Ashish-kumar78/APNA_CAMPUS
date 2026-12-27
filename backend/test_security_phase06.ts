/**
 * Phase 0.6 — Application Security & Production Readiness Verification Tests
 * Runs completely offline with mocked Express/NestJS contexts (zero live DB writes).
 */
import assert from 'assert';
import { securityHeadersMiddleware } from './src/common/middleware/security-headers.middleware';
import { createRateLimitMiddleware } from './src/common/middleware/rate-limit.middleware';
import { validateUploadBuffer } from './src/common/security/upload-policy';
import { AllExceptionsFilter } from './src/common/filters/http-exception.filter';
import { ArgumentsHost, BadRequestException } from '@nestjs/common';

function mockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: any = null;
  return {
    headers,
    get statusCode() { return statusCode; },
    get body() { return body; },
    setHeader(k: string, v: string) { headers[k.toLowerCase()] = v; },
    removeHeader(k: string) { delete headers[k.toLowerCase()]; },
    status(code: number) { statusCode = code; return this; },
    json(payload: any) { body = payload; return this; },
  };
}

let passed = 0;
let failed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  PASS: ${name}`);
    passed++;
  } catch (e: any) {
    console.error(`  FAIL: ${name} -> ${e.message}`);
    failed++;
  }
}

console.log('\n=== Phase 0.6 Application Security Tests ===\n');

// 1. Security Headers + X-Request-Id
test('1. Security headers set Helmet defaults, CSP, and X-Request-Id', () => {
  const req: any = { path: '/api/students', headers: {}, secure: true };
  const res = mockRes();
  let nextCalled = false;
  securityHeadersMiddleware(req, res as any, () => { nextCalled = true; });
  assert.strictEqual(nextCalled, true);
  assert.ok(res.headers['x-request-id']?.length >= 8);
  assert.strictEqual(res.headers['x-content-type-options'], 'nosniff');
  assert.strictEqual(res.headers['x-frame-options'], 'DENY');
  assert.strictEqual(res.headers['referrer-policy'], 'strict-origin-when-cross-origin');
  assert.ok(res.headers['content-security-policy']?.includes("default-src 'none'"));
  assert.ok(res.headers['strict-transport-security']?.includes('max-age=31536000'));
});

test('2. Swagger docs route receives permissive docs CSP while keeping frame-ancestors none', () => {
  const req: any = { path: '/api/docs/', headers: {}, secure: false };
  const res = mockRes();
  securityHeadersMiddleware(req, res as any, () => {});
  assert.ok(res.headers['content-security-policy']?.includes("script-src 'self'"));
  assert.ok(res.headers['content-security-policy']?.includes("frame-ancestors 'none'"));
});

// 2. Rate limiting (college Wi-Fi-friendly NAT keying + 429)
test('3. Rate limiter isolates different identifiers behind shared campus NAT IP', () => {
  process.env.RATE_LIMIT_LOGIN_MAX = '2';
  const mw = createRateLimitMiddleware();
  const makeReq = (id: string): any => ({ method: 'POST', path: '/api/auth/login', headers: { 'x-forwarded-for': '203.0.113.10' }, socket: {}, body: { identifier: id } });

  for (let i = 0; i < 2; i++) {
    const res = mockRes();
    let ok = false;
    mw(makeReq('STU-1'), res as any, () => { ok = true; });
    assert.strictEqual(ok, true);
  }
  const blockedRes = mockRes();
  mw(makeReq('STU-1'), blockedRes as any, () => { throw new Error('Should have been rate limited'); });
  assert.strictEqual(blockedRes.statusCode, 429);
  assert.ok(Number(blockedRes.headers['retry-after']) >= 1);

  // Different student behind the SAME campus NAT IP still logs in cleanly!
  const otherStuRes = mockRes();
  let otherOk = false;
  mw(makeReq('STU-2'), otherStuRes as any, () => { otherOk = true; });
  assert.strictEqual(otherOk, true);
  delete process.env.RATE_LIMIT_LOGIN_MAX;
});

test('4. Health endpoints bypass rate limiting', () => {
  process.env.RATE_LIMIT_GENERAL_MAX = '1';
  const mw = createRateLimitMiddleware();
  for (let i = 0; i < 5; i++) {
    const res = mockRes();
    let ok = false;
    mw({ method: 'GET', path: '/api/health', headers: {}, socket: {} } as any, res as any, () => { ok = true; });
    assert.strictEqual(ok, true);
  }
  delete process.env.RATE_LIMIT_GENERAL_MAX;
});

// 3. File upload validation policy
test('5. Accepts genuine PDF upload and generates UUID filename', () => {
  const out = validateUploadBuffer({
    category: 'student_document',
    originalName: '../my marksheet.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7\nsynthetic test content'),
  });
  assert.strictEqual(out.extension, '.pdf');
  assert.ok(/^[0-9a-f-]{36}\.pdf$/.test(out.safeFileName));
});

test('6. Rejects disguised executable (MZ header) claiming to be PDF', () => {
  assert.throws(() => {
    validateUploadBuffer({
      category: 'payment_proof',
      originalName: 'receipt.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03]),
    });
  }, BadRequestException);
});

test('7. Rejects double extension (shell.php.pdf) and SVG XSS payloads', () => {
  assert.throws(() => {
    validateUploadBuffer({
      category: 'student_document',
      originalName: 'shell.php.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.7'),
    });
  }, BadRequestException);

  assert.throws(() => {
    validateUploadBuffer({
      category: 'complaint_image',
      originalName: 'pic.png',
      mimeType: 'image/png',
      buffer: Buffer.from('<svg onload=alert(1)></svg>'),
    });
  }, BadRequestException);
});

test('8. Rejects oversized file uploads', () => {
  assert.throws(() => {
    validateUploadBuffer({
      category: 'complaint_image',
      originalName: 'huge.png',
      mimeType: 'image/png',
      buffer: Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(6 * 1024 * 1024)]),
    });
  }, BadRequestException);
});

// 4. Global Exception Filter
function invokeFilter(exc: unknown) {
  const res = mockRes();
  const req: any = { method: 'GET', path: '/api/test', requestId: 'req-test-1234' };
  const host = {
    switchToHttp: () => ({ getResponse: () => res, getRequest: () => req }),
  } as unknown as ArgumentsHost;
  new AllExceptionsFilter().catch(exc, host);
  return res;
}

test('9. Exception filter masks raw internal 500 errors and strips demo mode message', () => {
  const r1 = invokeFilter(new Error('SECRET postgresql://admin:pw@host/db leaked'));
  assert.strictEqual(r1.statusCode, 500);
  assert.strictEqual(r1.body.message, 'Internal server error.');
  assert.strictEqual(r1.body.requestId, 'req-test-1234');
  assert.ok(!JSON.stringify(r1.body).includes('postgresql://'));

  const r2 = invokeFilter({ code: 'P1001', message: "Can't reach database server" });
  assert.strictEqual(r2.statusCode, 503);
  assert.ok(!String(r2.body.message).toLowerCase().includes('demo mode'));
});

test('10. Exception filter maps Prisma P2002->409, P2025->404, P2003->400', () => {
  assert.strictEqual(invokeFilter({ code: 'P2002', message: 'Unique' }).statusCode, 409);
  assert.strictEqual(invokeFilter({ code: 'P2025', message: 'Missing' }).statusCode, 404);
  assert.strictEqual(invokeFilter({ code: 'P2003', message: 'FK' }).statusCode, 400);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed (total ${passed + failed})\n`);
if (failed > 0) process.exit(1);

