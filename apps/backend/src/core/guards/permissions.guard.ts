import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../database/prisma.service';
import { PERMISSION_KEY, RequiredPermission } from '../decorators/permissions.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<RequiredPermission>(PERMISSION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required) return true;

    const { user } = context.switchToHttp().getRequest<{ user?: { id: string; type: string; roles?: string[] } }>();
    if (!user || user.type !== 'admin') {
      throw new ForbiddenException('Admin access required');
    }
    if (user.roles?.includes('SUPER_ADMIN')) return true;

    const count = await this.prisma.rolePermission.count({
      where: {
        role: { adminUsers: { some: { adminUserId: user.id } } },
        permission: { resource: required.resource, action: required.action },
      },
    });

    if (count === 0) {
      throw new ForbiddenException(`Missing permission: ${required.resource}:${required.action}`);
    }
    return true;
  }
}

