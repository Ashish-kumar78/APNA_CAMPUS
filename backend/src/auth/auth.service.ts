import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { getRequiredJwtSecret, getJwtExpiresIn } from '../config/env';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const BCRYPT_ROUNDS = 12;
const INVALID_CREDENTIALS_MSG =
  'Invalid credentials. Please check your College ID and password.';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(private readonly prisma: PrismaService) {}

  private resolvePreferencesFallbackPath(): string {
    const baseDir = process.cwd().endsWith('backend')
      ? process.cwd()
      : path.resolve(process.cwd(), 'backend');
    return path.resolve(baseDir, 'data', 'user_preferences_store.json');
  }

  formatAuthenticatedUser(user: any, studentRecordOverride?: any) {
    const studentRecord =
      studentRecordOverride !== undefined ? studentRecordOverride : user?.student || null;
    const roleEnum = user.roleEnum || user.role;
    const roleKey = String(roleEnum).toLowerCase();

    const photoDoc = studentRecord?.documents?.find(
      (d: any) =>
        d.category === 'photo' || /photo|passport/i.test(d.fileName || d.category || ''),
    );
    const studentPhoto = photoDoc?.fileUrl || null;

    const regNo =
      roleEnum === 'STUDENT'
        ? studentRecord?.rollNumber || studentRecord?.studentId || user.identifier
        : undefined;
    const facultyId =
      roleEnum !== 'STUDENT' && user.identifier
        ? String(user.identifier).toUpperCase()
        : undefined;

    return {
      id: user.id,
      name: studentRecord?.name || user.name,
      email: studentRecord?.email || user.email,
      personalEmail: studentRecord?.personalEmail || null,
      phone: studentRecord?.phone || user.phone || null,
      identifier: studentRecord?.studentId || user.identifier,
      studentId: studentRecord?.studentId || user.identifier,
      rollNumber: studentRecord?.rollNumber || user.identifier,
      registrationNumber: regNo,
      identity: facultyId || regNo,
      photo: studentPhoto,
      photoUrl: studentPhoto,
      avatar: studentPhoto,
      role: roleKey,
      roleEnum,
      designation: user.designation || user.detail || '',
      permissions: Array.isArray(user.permissions) ? user.permissions : [],
      department: studentRecord?.department || user.department || '',
      program: studentRecord?.programme?.name || studentRecord?.department || '',
      course: studentRecord?.programme?.name || '',
      branch: studentRecord?.department || user.department || '',
      semester: studentRecord?.semester || '',
      section: studentRecord?.section || '',
      batch: studentRecord?.academicYear || '',
      academicYear: studentRecord?.academicYear || '',
      gender: studentRecord?.gender || null,
      dob: studentRecord?.dob || null,
      category: studentRecord?.category || null,
      guardians: studentRecord?.guardians || [],
      addresses: studentRecord?.addresses || [],
      detail: studentRecord
        ? [studentRecord.semester, studentRecord.section].filter(Boolean).join(' · ')
        : user.detail || '',
      lastLogin: user.lastLogin || null,
    };
  }

  private signAccessToken(user: {
    id: string;
    email: string;
    role: string;
    identifier: string;
  }): string {
    const secret = getRequiredJwtSecret();
    const expiresIn = getJwtExpiresIn() as jwt.SignOptions['expiresIn'];
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      identifier: user.identifier,
    };
    return jwt.sign(payload, secret, { expiresIn });
  }

  async login(dto: LoginDto) {
    if (!dto || typeof dto.identifier !== 'string' || !dto.identifier.trim()) {
      throw new BadRequestException('Identifier is required.');
    }
    if (typeof dto.password !== 'string' || !dto.password.length) {
      throw new BadRequestException('Password is required.');
    }

    const trimmedId = dto.identifier.trim();
    const rawKey = trimmedId.toLowerCase();

    // Lookup user by exact identifier/email (case-insensitive fallback)
    let user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { identifier: trimmedId },
          { email: rawKey },
          { identifier: { equals: rawKey, mode: 'insensitive' } },
          { email: { equals: rawKey, mode: 'insensitive' } },
        ],
      },
    });

    // Also allow students to sign in using their linked roll number, student ID, or email
    if (!user) {
      const studentMatch = await this.prisma.student.findFirst({
        where: {
          OR: [
            { rollNumber: { equals: trimmedId, mode: 'insensitive' } },
            { studentId: { equals: trimmedId, mode: 'insensitive' } },
            { email: { equals: rawKey, mode: 'insensitive' } },
            { personalEmail: { equals: rawKey, mode: 'insensitive' } },
          ],
        },
        select: { userId: true },
      });
      if (studentMatch?.userId) {
        user = await this.prisma.user.findUnique({
          where: { id: studentMatch.userId },
        });
      }
    }

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException(INVALID_CREDENTIALS_MSG);
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException(INVALID_CREDENTIALS_MSG);
    }

    if (!user.isActive) {
      throw new UnauthorizedException(
        'Your account is currently disabled. Please contact the administrator.',
      );
    }

    if (!user.isActivated && user.role !== 'STUDENT') {
      throw new UnauthorizedException('Activate your account before signing in.');
    }

    const accessToken = this.signAccessToken({
      id: user.id,
      email: user.email,
      role: user.role,
      identifier: user.identifier,
    });

    const loginTime = new Date();
    this.prisma.user
      .update({
        where: { id: user.id },
        data: { lastLogin: loginTime, isActivated: true },
      })
      .catch((err) => {
        this.logger.warn(`Failed to update lastLogin for user ${user?.id}: ${err?.message}`);
      });

    let studentRecord: any = null;
    if (user.role === 'STUDENT') {
      studentRecord = await this.prisma.student.findFirst({
        where: {
          OR: [
            { userId: user.id },
            { studentId: user.identifier },
            { rollNumber: user.identifier },
          ],
        },
        include: {
          programme: true,
          guardians: true,
          addresses: true,
          documents: true,
        },
      });
    }

    return {
      success: true,
      accessToken,
      user: this.formatAuthenticatedUser(
        { ...user, lastLogin: loginTime },
        studentRecord,
      ),
    };
  }

  async validateUserById(id: string) {
    if (!id || typeof id !== 'string' || !id.trim()) {
      return null;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: id.trim() },
      select: {
        id: true,
        name: true,
        email: true,
        identifier: true,
        role: true,
        department: true,
        detail: true,
        designation: true,
        permissions: true,
        isActive: true,
        isActivated: true,
        student: true,
        faculty: true,
        hod: true,
      },
    });

    if (!user || !user.isActive) {
      return null;
    }

    if (!user.isActivated && user.role !== 'STUDENT') {
      return null;
    }

    const roleKey = user.role.toLowerCase();
    const regNo = user.student?.rollNumber || user.student?.studentId;

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      identifier: user.identifier,
      role: roleKey,
      roleEnum: user.role,
      permissions: Array.isArray(user.permissions) ? user.permissions : [],
      registrationNumber: regNo,
      identity: user.faculty?.employeeId || regNo,
      department: user.department || '',
      detail: user.detail || '',
    };
  }

  async checkActivationToken(token: string) {
    if (!token || typeof token !== 'string' || !token.trim()) {
      throw new BadRequestException('Activation token is required.');
    }
    const cleanToken = token.trim();
    const tokenHash = crypto.createHash('sha256').update(cleanToken).digest('hex');
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ activationToken: tokenHash }, { activationToken: cleanToken }],
        isActivated: false,
        isActive: true,
        tokenExpiresAt: { gt: new Date() },
      },
      include: { student: true },
    });

    if (!user) {
      throw new BadRequestException('Invalid or expired activation link.');
    }

    return {
      success: true,
      valid: true,
      name: user.name,
      email: user.email,
      identifier: user.identifier,
      studentId: user.student?.studentId,
      rollNumber: user.student?.rollNumber,
      expiresAt: user.tokenExpiresAt,
    };
  }

  async activateAccount(token: string, newPassword: string) {
    if (!token || typeof token !== 'string' || !token.trim()) {
      throw new BadRequestException('Activation token is required.');
    }

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      throw new BadRequestException(
        'Password must be at least 6 characters long.',
      );
    }

    const cleanToken = token.trim();
    const tokenHash = crypto.createHash('sha256').update(cleanToken).digest('hex');

    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ activationToken: tokenHash }, { activationToken: cleanToken }],
        isActivated: false,
        isActive: true,
        tokenExpiresAt: { gt: new Date() },
      },
    });

    if (!user) {
      throw new BadRequestException('Invalid or expired activation token.');
    }

    const salt = await bcrypt.genSalt(BCRYPT_ROUNDS);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    const updatedUser = await this.prisma.$transaction(async (tx) => {
      const activation = await tx.user.updateMany({
        where: {
          id: user.id,
          activationToken: user.activationToken,
          isActivated: false,
          isActive: true,
          tokenExpiresAt: { gt: new Date() },
        },
        data: {
          passwordHash,
          isActivated: true,
          activationToken: null,
          tokenExpiresAt: null,
        },
      });
      if (activation.count !== 1) {
        throw new BadRequestException(
          'Invalid, expired, or already-used activation token.',
        );
      }

      return tx.user.findUniqueOrThrow({
        where: { id: user.id },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          identifier: true,
          role: true,
          department: true,
          detail: true,
          designation: true,
          permissions: true,
          lastLogin: true,
          student: {
            include: {
              programme: true,
              guardians: true,
              addresses: true,
              documents: true,
            },
          },
          faculty: true,
          hod: true,
        },
      });
    });

    const accessToken = this.signAccessToken({
      id: updatedUser.id,
      email: updatedUser.email,
      role: updatedUser.role,
      identifier: updatedUser.identifier,
    });

    return {
      success: true,
      message: 'Account activated successfully! Welcome to Apna Campus.',
      accessToken,
      user: this.formatAuthenticatedUser(updatedUser, updatedUser.student),
    };
  }

  async forgotPassword(emailOrIdentifier: string) {
    if (
      !emailOrIdentifier ||
      typeof emailOrIdentifier !== 'string' ||
      !emailOrIdentifier.trim()
    ) {
      throw new BadRequestException(
        'Email or registration identifier is required.',
      );
    }
    const rawKey = emailOrIdentifier.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { identifier: { equals: rawKey, mode: 'insensitive' } },
          { email: { equals: rawKey, mode: 'insensitive' } },
          { student: { studentId: { equals: rawKey, mode: 'insensitive' } } },
          { student: { rollNumber: { equals: rawKey, mode: 'insensitive' } } },
          { student: { email: { equals: rawKey, mode: 'insensitive' } } },
          { student: { personalEmail: { equals: rawKey, mode: 'insensitive' } } },
        ],
      },
    });

    if (!user || !user.isActive) {
      return {
        success: true,
        message:
          'If an account exists with those details, a reset token has been issued.',
      };
    }

    const resetToken = crypto.randomBytes(24).toString('hex');
    const tokenExpiresAt = new Date(Date.now() + 3600000);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { resetToken, tokenExpiresAt },
    });

    const isProduction = process.env.NODE_ENV === 'production';

    return {
      success: true,
      message:
        'If an account exists with those details, a reset token has been issued to the registered channel.',
      ...(isProduction
        ? {}
        : { debugToken: resetToken, expiresAt: tokenExpiresAt }),
    };
  }

  async resetPassword(resetToken: string, newPassword: string) {
    if (!resetToken || typeof resetToken !== 'string' || !resetToken.trim()) {
      throw new BadRequestException('Reset token is required.');
    }

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      throw new BadRequestException(
        'Password must be at least 6 characters long.',
      );
    }

    const cleanToken = resetToken.trim();

    const user = await this.prisma.user.findFirst({
      where: {
        resetToken: cleanToken,
        isActive: true,
        tokenExpiresAt: { gt: new Date() },
      },
    });

    if (!user) {
      throw new BadRequestException(
        'Invalid or expired password reset token.',
      );
    }

    const salt = await bcrypt.genSalt(BCRYPT_ROUNDS);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: {
          id: user.id,
          resetToken: cleanToken,
          isActive: true,
          tokenExpiresAt: { gt: new Date() },
        },
        data: {
          passwordHash,
          resetToken: null,
          tokenExpiresAt: null,
        },
      });
      if (updated.count !== 1) {
        throw new BadRequestException(
          'Invalid, expired, or already-used password reset token.',
        );
      }
    });

    return {
      success: true,
      message:
        'Password has been reset successfully. You can now log in with your new password.',
    };
  }

  async getUserPreferences(rawUserId: string) {
    const userId = String(rawUserId || '').trim().toLowerCase();
    if (!userId) {
      throw new BadRequestException('Authenticated user ID is required.');
    }
    const fallbackPath = this.resolvePreferencesFallbackPath();
    const prefs = { theme: 'light', language: 'en' };

    try {
      const dbPref = await (this.prisma as any).userPreference.findUnique({
        where: { userId },
      });
      if (dbPref) {
        return {
          theme: dbPref.theme || 'light',
          language: dbPref.language || 'en',
        };
      }
    } catch (e: any) {
      this.logger.debug(`Prisma getUserPreferences fallback: ${e?.message}`);
    }

    try {
      if (fs.existsSync(fallbackPath)) {
        const fileData = JSON.parse(fs.readFileSync(fallbackPath, 'utf8'));
        if (fileData[userId]) {
          return fileData[userId];
        }
      }
    } catch {}

    return prefs;
  }

  async updateUserPreferences(
    rawUserId: string,
    updates: { theme?: string; language?: string },
  ) {
    const userId = String(rawUserId || '').trim().toLowerCase();
    if (!userId) {
      throw new BadRequestException('Authenticated user ID is required.');
    }
    const fallbackPath = this.resolvePreferencesFallbackPath();

    const current = await this.getUserPreferences(userId);
    const newTheme =
      updates?.theme && ['light', 'dark'].includes(updates.theme)
        ? updates.theme
        : current.theme;
    const newLang =
      updates?.language && ['en', 'hi'].includes(updates.language)
        ? updates.language
        : current.language;

    const updated = {
      theme: newTheme,
      language: newLang,
    };

    try {
      await (this.prisma as any).userPreference.upsert({
        where: { userId },
        create: {
          userId,
          theme: updated.theme,
          language: updated.language,
        },
        update: {
          theme: updated.theme,
          language: updated.language,
        },
      });
    } catch (e: any) {
      this.logger.debug(`Prisma updateUserPreferences fallback: ${e?.message}`);
    }

    try {
      const dir = path.dirname(fallbackPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      let fileData: any = {};
      if (fs.existsSync(fallbackPath)) {
        fileData = JSON.parse(fs.readFileSync(fallbackPath, 'utf8'));
      }
      fileData[userId] = updated;
      fs.writeFileSync(fallbackPath, JSON.stringify(fileData, null, 2), 'utf8');
    } catch {}

    return updated;
  }
}
