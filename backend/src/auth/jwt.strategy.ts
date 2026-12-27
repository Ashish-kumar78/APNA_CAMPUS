import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';
import { getRequiredJwtSecret } from '../config/env';

export interface JwtTokenPayload {
  sub: string;
  email?: string;
  role?: string;
  identifier?: string;
  iat?: number;
  exp?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: getRequiredJwtSecret(),
    });
  }

  async validate(payload: JwtTokenPayload) {
    if (!payload || typeof payload.sub !== 'string' || !payload.sub.trim()) {
      throw new UnauthorizedException('Invalid authentication token payload.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub.trim() },
      select: {
        id: true,
        email: true,
        identifier: true,
        name: true,
        phone: true,
        role: true,
        department: true,
        detail: true,
        designation: true,
        permissions: true,
        isActive: true,
        isActivated: true,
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

    if (!user) {
      throw new UnauthorizedException('User account not found.');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Your account is currently disabled. Please contact the administrator.');
    }

    if (!user.isActivated && user.role !== 'STUDENT') {
      throw new UnauthorizedException('User account is not activated.');
    }

    return {
      id: user.id,
      email: user.email,
      identifier: user.identifier,
      name: user.name,
      phone: user.phone,
      role: user.role,
      roleEnum: user.role,
      department: user.department,
      detail: user.detail,
      designation: user.designation,
      permissions: Array.isArray(user.permissions) ? user.permissions : [],
      lastLogin: user.lastLogin,
      student: user.student || null,
      faculty: user.faculty || null,
      hod: user.hod || null,
    };
  }
}
