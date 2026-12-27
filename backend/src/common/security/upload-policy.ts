import * as crypto from 'crypto';
import * as path from 'path';
import { BadRequestException } from '@nestjs/common';

export type UploadCategory =
  | 'student_document'
  | 'assignment'
  | 'study_notes'
  | 'complaint_image'
  | 'payment_proof';

export interface UploadRule {
  allowedExtensions: string[];
  allowedMimeTypes: string[];
  maxBytes: number;
}

const MB = 1024 * 1024;

export const UPLOAD_POLICIES: Record<UploadCategory, UploadRule> = {
  student_document: {
    allowedExtensions: ['.pdf', '.jpg', '.jpeg', '.png'],
    allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    maxBytes: Number(process.env.UPLOAD_MAX_DOC_MB || 5) * MB,
  },
  assignment: {
    allowedExtensions: ['.pdf', '.docx', '.pptx', '.xlsx', '.txt', '.jpg', '.jpeg', '.png'],
    allowedMimeTypes: [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'image/jpeg',
      'image/png',
    ],
    maxBytes: Number(process.env.UPLOAD_MAX_ASSIGNMENT_MB || 15) * MB,
  },
  study_notes: {
    allowedExtensions: ['.pdf', '.docx', '.pptx', '.xlsx', '.txt', '.jpg', '.jpeg', '.png'],
    allowedMimeTypes: [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'image/jpeg',
      'image/png',
    ],
    maxBytes: Number(process.env.UPLOAD_MAX_NOTES_MB || 15) * MB,
  },
  complaint_image: {
    allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxBytes: Number(process.env.UPLOAD_MAX_IMAGE_MB || 5) * MB,
  },
  payment_proof: {
    allowedExtensions: ['.pdf', '.jpg', '.jpeg', '.png'],
    allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    maxBytes: Number(process.env.UPLOAD_MAX_PROOF_MB || 5) * MB,
  },
};

const DANGEROUS_EXTENSIONS = /\.(exe|dll|bat|cmd|ps1|sh|php|jsp|asp|aspx|js|mjs|cjs|html|htm|svg|vbs|jar|msi|scr|com)$/i;

export function hasExecutableMagicBytes(buf: Buffer): boolean {
  if (!buf || buf.length < 2) return false;
  // Windows PE (MZ)
  if (buf[0] === 0x4d && buf[1] === 0x5a) return true;
  // Linux ELF (\x7fELF)
  if (buf.length >= 4 && buf[0] === 0x7f && buf[1] === 0x45 && buf[2] === 0x4c && buf[3] === 0x46) return true;
  // Shebang (#!)
  if (buf[0] === 0x23 && buf[1] === 0x21) return true;
  // Active HTML/SVG/script content check on first 256 bytes
  const head = buf.subarray(0, Math.min(256, buf.length)).toString('utf8').toLowerCase();
  if (/<script|<svg|<html|<!doctype\s+html/i.test(head)) return true;
  return false;
}

export function matchesExpectedMagicBytes(ext: string, buf: Buffer): boolean {
  if (!buf || buf.length < 4) return false;
  switch (ext) {
    case '.pdf':
      return buf.subarray(0, 5).toString('ascii') === '%PDF-';
    case '.jpg':
    case '.jpeg':
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case '.png':
      return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    case '.webp':
      return buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
    case '.docx':
    case '.pptx':
    case '.xlsx':
      // OOXML ZIP container (PK\x03\x04)
      return buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
    case '.txt':
      return !buf.subarray(0, Math.min(512, buf.length)).includes(0x00);
    default:
      return false;
  }
}

export function generateSafeStoredFilename(originalName: string): string {
  const base = path.basename(originalName || 'upload.bin');
  const ext = path.extname(base).toLowerCase().replace(/[^.a-z0-9]/g, '') || '.bin';
  return `${crypto.randomUUID()}${ext}`;
}

export function validateUploadBuffer(params: {
  category: UploadCategory;
  originalName: string;
  mimeType: string;
  buffer: Buffer;
}): { safeFileName: string; extension: string; sizeBytes: number } {
  const rule = UPLOAD_POLICIES[params.category];
  if (!rule) throw new BadRequestException('Unsupported upload category.');

  const baseName = path.basename(String(params.originalName || '')).trim();
  if (!baseName || baseName.includes('\0') || baseName.includes('..')) {
    throw new BadRequestException('Invalid filename.');
  }

  // Block dangerous single or double extensions (e.g. shell.php.pdf, malware.exe.jpg)
  const parts = baseName.split('.');
  if (parts.length < 2) throw new BadRequestException('File extension is required.');
  for (let i = 1; i < parts.length; i++) {
    if (DANGEROUS_EXTENSIONS.test('.' + parts[i])) {
      throw new BadRequestException('File type is not permitted for security reasons.');
    }
  }

  const ext = path.extname(baseName).toLowerCase();
  if (!rule.allowedExtensions.includes(ext)) {
    throw new BadRequestException(`Allowed extensions for ${params.category}: ${rule.allowedExtensions.join(', ')}`);
  }

  const mime = String(params.mimeType || '').toLowerCase().split(';')[0].trim();
  if (!rule.allowedMimeTypes.includes(mime)) {
    throw new BadRequestException(`MIME type '${mime || 'unknown'}' is not permitted for ${params.category}.`);
  }

  const size = params.buffer?.length || 0;
  if (size <= 0) throw new BadRequestException('Empty file uploads are not permitted.');
  if (size > rule.maxBytes) {
    throw new BadRequestException(`File exceeds maximum allowed size (${Math.round(rule.maxBytes / MB)} MB).`);
  }

  if (hasExecutableMagicBytes(params.buffer) || !matchesExpectedMagicBytes(ext, params.buffer)) {
    throw new BadRequestException('File content does not match the declared file type or contains disallowed content.');
  }

  return {
    safeFileName: generateSafeStoredFilename(baseName),
    extension: ext,
    sizeBytes: size,
  };
}

