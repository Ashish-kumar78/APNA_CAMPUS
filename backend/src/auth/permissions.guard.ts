import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
  Optional,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from './permissions.decorator';
import { IS_PUBLIC_KEY } from './public.decorator';
import { hasPermission, resolveCanonicalPermission } from '../rbac/rbac';

@Injectable()
export class PermissionsGuard implements CanActivate {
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

    const requiredPermissions = this.reflector?.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    if (!user || !user.role) {
      throw new UnauthorizedException('Authentication required.');
    }

    const directPermissions: string[] = Array.isArray(user.permissions)
      ? user.permissions
      : [];

    const hasAllOrAny = requiredPermissions.every((perm) => {
      const canonical = resolveCanonicalPermission(perm);
      // Never accept wildcard '*' from stored user arrays — require explicit permission match
      const directMatch = directPermissions.some(
        (dp) => dp !== '*' && resolveCanonicalPermission(dp) === canonical,
      );
      if (directMatch) return true;
      return hasPermission(String(user.role), perm);
    });

    if (!hasAllOrAny) {
      throw new ForbiddenException(
        `Access denied. Missing required permission(s): [${requiredPermissions.join(', ')}].`,
      );
    }

    return true;
  }
}
