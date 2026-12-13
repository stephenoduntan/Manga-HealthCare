import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { hasAdminPermission, type AdminPermission } from '@manga/api-contract';
import { ADMIN_PERMISSIONS_KEY } from '../decorators/admin-permission.decorator';

@Injectable()
export class AdminPermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<AdminPermission[] | undefined>(
      ADMIN_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required || required.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request?.user;
    if (!user || user.role !== 'ADMIN') {
      throw new ForbiddenException('Admin access required.');
    }

    const allowed = hasAdminPermission(user.rbac_role, required, user.permissions);
    if (!allowed) {
      throw new ForbiddenException(
        `Insufficient admin permissions. Required: ${required.join(' or ')}.`,
      );
    }

    return true;
  }
}
