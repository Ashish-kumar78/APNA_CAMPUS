import * as fs from 'fs';
import * as path from 'path';
import { Injectable, Logger } from '@nestjs/common';

export interface ActivationEmailPayload {
  to: string;
  name: string;
  identifier: string;
  activationUrl: string;
  expiresAt: Date;
}

export interface PasswordResetEmailPayload {
  to: string;
  name: string;
  resetUrl: string;
  expiresAt: Date;
}

export interface EmailDeliveryResult {
  delivered: boolean;
  provider: 'smtp' | 'local_dev_mailbox' | 'smtp_unconfigured';
  message: string;
  mailboxFile?: string;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderActivationEmailHtml(payload: ActivationEmailPayload): string {
  const safeName = escapeHtml(payload.name);
  const safeId = escapeHtml(payload.identifier);
  const safeUrl = escapeHtml(payload.activationUrl);
  const expiryText = escapeHtml(payload.expiresAt.toUTCString());
  const supportEmail = escapeHtml(process.env.SUPPORT_EMAIL || 'admissions@campus.edu.in');

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>Activate Your APNA CAMPUS Account</title></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="560" cellspacing="0" cellpadding="0" style="background:#ffffff;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;">
        <tr><td style="background:#1e3a8a;color:#ffffff;padding:24px 28px;">
          <div style="font-size:18px;font-weight:700;letter-spacing:0.3px;">APNA CAMPUS ERP</div>
          <div style="font-size:12px;opacity:0.85;margin-top:4px;">GIFT Autonomous College, Bhubaneswar</div>
        </td></tr>
        <tr><td style="padding:28px;">
          <h2 style="margin:0 0 12px;font-size:18px;color:#0f172a;">Welcome, ${safeName}</h2>
          <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">
            Your student account (<strong>${safeId}</strong>) has been created. For your security, no default password was issued.
            Click the button below to activate your account and choose your own password.
          </p>
          <p style="margin:24px 0;">
            <a href="${safeUrl}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 24px;border-radius:8px;">
              Activate Student Account
            </a>
          </p>
          <p style="margin:0 0 10px;font-size:12px;color:#64748b;">
            This single-use link expires on <strong>${expiryText}</strong>.
          </p>
          <p style="margin:0;font-size:12px;color:#64748b;">
            If you did not expect this email, please ignore it or contact <a href="mailto:${supportEmail}" style="color:#2563eb;">${supportEmail}</a>.
          </p>
        </td></tr>
        <tr><td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:14px 28px;font-size:11px;color:#64748b;">
          &copy; ${new Date().getUTCFullYear()} APNA CAMPUS · Automated Institutional Notification
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function renderPasswordResetEmailHtml(payload: PasswordResetEmailPayload): string {
  const safeName = escapeHtml(payload.name);
  const safeUrl = escapeHtml(payload.resetUrl);
  const expiryText = escapeHtml(payload.expiresAt.toUTCString());
  const supportEmail = escapeHtml(process.env.SUPPORT_EMAIL || 'support@campus.edu.in');

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>Reset Your APNA CAMPUS Password</title></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="560" cellspacing="0" cellpadding="0" style="background:#ffffff;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;">
        <tr><td style="background:#1e3a8a;color:#ffffff;padding:24px 28px;">
          <div style="font-size:18px;font-weight:700;">APNA CAMPUS ERP</div>
          <div style="font-size:12px;opacity:0.85;margin-top:4px;">Password Reset Request</div>
        </td></tr>
        <tr><td style="padding:28px;">
          <h2 style="margin:0 0 12px;font-size:18px;color:#0f172a;">Hello, ${safeName}</h2>
          <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#334155;">
            We received a request to reset your password. Use the button below before <strong>${expiryText}</strong>.
          </p>
          <p style="margin:24px 0;">
            <a href="${safeUrl}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 24px;border-radius:8px;">
              Reset Password
            </a>
          </p>
          <p style="margin:0;font-size:12px;color:#64748b;">
            If you did not request this, contact <a href="mailto:${supportEmail}" style="color:#2563eb;">${supportEmail}</a>.
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/**
 * Email provider abstraction (Phase 1.1C).
 * - Uses dynamic Nodemailer SMTP transport when installed and SMTP_HOST/USER/PASS are set.
 * - Falls back to gitignored local dev mailbox (backend/.dev-mailbox/) outside production.
 * - NEVER logs activation/reset tokens or plaintext passwords to stdout.
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  private getMailboxDir(): string {
    const baseDir = process.cwd().endsWith('backend')
      ? process.cwd()
      : path.resolve(process.cwd(), 'backend');
    return path.resolve(baseDir, '.dev-mailbox');
  }

  private async trySendViaSmtp(params: { to: string; subject: string; html: string }): Promise<EmailDeliveryResult | null> {
    const host = process.env.SMTP_HOST;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    if (!host || !user || !pass) return null;

    let nodemailer: any;
    try {
      // Optional runtime dependency so offline builds remain green without requiring install
      nodemailer = require('nodemailer');
    } catch {
      this.logger.warn('SMTP credentials are configured but nodemailer package is not installed.');
      return {
        delivered: false,
        provider: 'smtp_unconfigured',
        message: 'Install nodemailer (`npm install nodemailer`) to enable SMTP delivery.',
      };
    }

    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;
    const from = process.env.SMTP_FROM || user;
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });

    try {
      await transporter.sendMail({ from, to: params.to, subject: params.subject, html: params.html });
      this.logger.log('Email dispatched via SMTP (recipient & links redacted).');
      return { delivered: true, provider: 'smtp', message: 'Email sent via SMTP.' };
    } catch (err: any) {
      this.logger.warn(`SMTP send failed: ${err?.message || 'unknown error'}`);
      return { delivered: false, provider: 'smtp', message: 'SMTP delivery failed; retry or use Resend.' };
    }
  }

  private writeDevMailbox(record: Record<string, unknown>, prefix: string, identifier: string): EmailDeliveryResult {
    try {
      const dir = this.getMailboxDir();
      fs.mkdirSync(dir, { recursive: true });
      const safeId = identifier.replace(/[^A-Za-z0-9_-]/g, '_');
      const fileName = `${prefix}_${safeId}_${Date.now()}.json`;
      const filePath = path.resolve(dir, fileName);
      fs.writeFileSync(filePath, JSON.stringify(record, null, 2), { encoding: 'utf8', mode: 0o600 });
      this.logger.log(`Email captured in local dev mailbox (.dev-mailbox/${fileName}).`);
      return {
        delivered: true,
        provider: 'local_dev_mailbox',
        message: 'Email written to local development mailbox (SMTP not configured).',
        mailboxFile: `.dev-mailbox/${fileName}`,
      };
    } catch (err: any) {
      this.logger.warn(`Could not write to local dev mailbox: ${err?.message || 'unknown error'}`);
      return { delivered: false, provider: 'smtp_unconfigured', message: 'Local dev mailbox write failed.' };
    }
  }

  async sendActivationEmail(payload: ActivationEmailPayload): Promise<EmailDeliveryResult> {
    const html = renderActivationEmailHtml(payload);
    const smtpResult = await this.trySendViaSmtp({
      to: payload.to,
      subject: 'Activate Your APNA CAMPUS Student Account',
      html,
    });
    if (smtpResult) return smtpResult;

    if (process.env.NODE_ENV === 'production') {
      this.logger.warn('SMTP not configured in production; activation email NOT sent.');
      return { delivered: false, provider: 'smtp_unconfigured', message: 'SMTP email service not configured.' };
    }

    return this.writeDevMailbox(
      {
        type: 'STUDENT_ACCOUNT_ACTIVATION',
        to: payload.to,
        name: payload.name,
        identifier: payload.identifier,
        activationUrl: payload.activationUrl,
        expiresAt: payload.expiresAt.toISOString(),
        html,
        createdAt: new Date().toISOString(),
      },
      'activation',
      payload.identifier,
    );
  }

  async sendPasswordResetEmail(payload: PasswordResetEmailPayload): Promise<EmailDeliveryResult> {
    const html = renderPasswordResetEmailHtml(payload);
    const smtpResult = await this.trySendViaSmtp({
      to: payload.to,
      subject: 'Reset Your APNA CAMPUS Password',
      html,
    });
    if (smtpResult) return smtpResult;

    if (process.env.NODE_ENV === 'production') {
      return { delivered: false, provider: 'smtp_unconfigured', message: 'SMTP email service not configured.' };
    }

    return this.writeDevMailbox(
      {
        type: 'PASSWORD_RESET',
        to: payload.to,
        name: payload.name,
        resetUrl: payload.resetUrl,
        expiresAt: payload.expiresAt.toISOString(),
        html,
        createdAt: new Date().toISOString(),
      },
      'password_reset',
      payload.to.split('@')[0] || 'user',
    );
  }
}
