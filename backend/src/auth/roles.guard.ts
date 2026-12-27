import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
  Optional,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { ROLES_KEY } from './roles.decorator';
import { IS_PUBLIC_KEY } from './public.decorator';
import { normalizeRole } from '../rbac/rbac';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(@Optional() private readonly reflector?: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (this.reflector) {
      const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
      ]);
      if (isPublic) {
        return true;
      }
    }

    const requiredRoles = this.reflector?.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    if (!user || !user.role) {
      throw new UnauthorizedException('Authentication required.');
    }

    const actualNorm = normalizeRole(String(user.role));
    const hasRole = requiredRoles.some((reqRole) => {
      if (reqRole === user.role) return true;
      const reqNorm = normalizeRole(String(reqRole));
      // Explicit equivalence: WARDEN and HOSTEL share hostel management routes
      if (
        (actualNorm === 'warden' && reqNorm === 'hostel') ||
        (actualNorm === 'hostel' && reqNorm === 'warden')
      ) {
        return true;
      }
      return actualNorm === reqNorm;
    });

    if (!hasRole) {
      throw new ForbiddenException(
        `Access denied. Requires role: [${requiredRoles.join(', ')}].`,
      );
    }

    return true;
  }
}
