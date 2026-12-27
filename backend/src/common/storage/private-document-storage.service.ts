import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { UploadCategory, validateUploadBuffer } from '../security/upload-policy';

export interface StoredPrivateFile {
  storageKey: string;
  originalName: string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
  sha256: string;
}

/**
 * Private local storage abstraction for student/admission documents (Phase 1.1).
 * Files are stored OUTSIDE any public web root with UUID filenames and served
 * exclusively through authenticated, RBAC-checked controller endpoints.
 */
@Injectable()
export class PrivateDocumentStorageService {
  private readonly rootDir: string;

  constructor() {
    const baseDir = process.cwd().endsWith('backend')
      ? process.cwd()
      : path.resolve(process.cwd(), 'backend');
    this.rootDir = process.env.PRIVATE_UPLOAD_DIR
      ? path.resolve(process.env.PRIVATE_UPLOAD_DIR)
      : path.resolve(baseDir, 'private_uploads');
  }

  private ensureDir(subDir: string): string {
    const safeSub = subDir.replace(/[^a-zA-Z0-9_-]/g, '');
    const target = path.resolve(this.rootDir, safeSub);
    if (!target.startsWith(this.rootDir)) {
      throw new BadRequestException('Invalid storage namespace.');
    }
    fs.mkdirSync(target, { recursive: true });
    return target;
  }

  saveValidatedBase64(params: {
    namespace: string;
    category: UploadCategory;
    originalName: string;
    mimeType: string;
    dataUrlOrBase64: string;
  }): StoredPrivateFile {
    const raw = String(params.dataUrlOrBase64 || '').trim();
    if (!raw) {
      throw new BadRequestException('Document file content is required.');
    }

    let mimeType = String(params.mimeType || '').trim();
    let base64Body = raw;
    const dataUrlMatch = raw.match(/^data:([^;]+);base64,(.+)$/s);
    if (dataUrlMatch) {
      mimeType = mimeType || dataUrlMatch[1].trim();
      base64Body = dataUrlMatch[2].trim();
    }

    let buffer: Buffer;
    try {
      buffer = Buffer.from(base64Body, 'base64');
    } catch {
      throw new BadRequestException('Malformed base64 document payload.');
    }

    const validated = validateUploadBuffer({
      category: params.category,
      originalName: params.originalName,
      mimeType,
      buffer,
    });

    const dir = this.ensureDir(params.namespace);
    const fullPath = path.resolve(dir, validated.safeFileName);
    if (!fullPath.startsWith(dir)) {
      throw new BadRequestException('Invalid document destination path.');
    }

    fs.writeFileSync(fullPath, buffer, { mode: 0o600 });
    const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
    const storageKey = `${params.namespace.replace(/[^a-zA-Z0-9_-]/g, '')}/${validated.safeFileName}`;

    return {
      storageKey,
      originalName: path.basename(params.originalName),
      mimeType,
      extension: validated.extension,
      sizeBytes: validated.sizeBytes,
      sha256,
    };
  }

  readPrivateFile(storageKey: string): Buffer {
    const normalized = path.normalize(String(storageKey || '')).replace(/^(\.\.(\/|\\|$))+/, '');
    const fullPath = path.resolve(this.rootDir, normalized);
    if (!fullPath.startsWith(this.rootDir) || !fs.existsSync(fullPath)) {
      throw new NotFoundException('Stored document file not found.');
    }
    return fs.readFileSync(fullPath);
  }
}

