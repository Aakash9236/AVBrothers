import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../core/database/prisma.service';
import { AuditService } from '../audit/audit.service';
import * as bcrypt from 'bcrypt';
import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private audit: AuditService,
  ) {}

  async listStaff() {
    return this.prisma.adminUser.findMany({
      select: {
        id: true, email: true, name: true, avatarUrl: true,
        isActive: true, totpEnabled: true, lastLoginAt: true, createdAt: true,
        roles: { include: { role: { select: { id: true, name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createStaff(
    actorId: string,
    dto: { email: string; name: string; password: string; roleIds: string[] },
  ) {
    const existing = await this.prisma.adminUser.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Admin email already exists');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const admin = await this.prisma.adminUser.create({
      data: {
        email: dto.email,
        name: dto.name,
        passwordHash,
        roles: { create: dto.roleIds.map((roleId) => ({ roleId })) },
      },
      select: {
        id: true, email: true, name: true, isActive: true,
        roles: { include: { role: { select: { id: true, name: true } } } },
      },
    });

    await this.audit.log({
      adminUserId: actorId,
      action: 'CREATE',
      resource: 'admin_users',
      resourceId: admin.id,
      newValues: { email: admin.email, name: admin.name, roleIds: dto.roleIds },
    });

    return admin;
  }

  async toggleStaffActive(actorId: string, targetId: string, isActive: boolean) {
    if (actorId === targetId) throw new BadRequestException('Cannot deactivate your own account');
    const admin = await this.prisma.adminUser.findUnique({ where: { id: targetId } });
    if (!admin) throw new NotFoundException('Staff member not found');

    const updated = await this.prisma.adminUser.update({
      where: { id: targetId },
      data: { isActive },
      select: { id: true, email: true, name: true, isActive: true },
    });

    await this.audit.log({
      adminUserId: actorId,
      action: 'UPDATE',
      resource: 'admin_users',
      resourceId: targetId,
      oldValues: { isActive: admin.isActive },
      newValues: { isActive },
    });

    return updated;
  }

  async setupTotp(adminId: string) {
    const admin = await this.prisma.adminUser.findUnique({ where: { id: adminId } });
    if (!admin) throw new NotFoundException('Admin not found');

    const issuer = this.config.get<string>('app.totp.issuer', 'AV Brothers Admin');
    const secret = speakeasy.generateSecret({
      name: `${issuer} (${admin.email})`,
      issuer,
    });

    await this.prisma.adminUser.update({
      where: { id: adminId },
      data: { totpSecret: secret.base32 },
    });

    const qrCodeDataUrl = await QRCode.toDataURL(secret.otpauth_url!);
    return { secret: secret.base32, qrCodeDataUrl };
  }

  async enableTotp(adminId: string, token: string) {
    const admin = await this.prisma.adminUser.findUnique({ where: { id: adminId } });
    if (!admin || !admin.totpSecret) throw new BadRequestException('TOTP not initialized');

    const verified = speakeasy.totp.verify({
      secret: admin.totpSecret,
      encoding: 'base32',
      token,
      window: 1,
    });
    if (!verified) throw new BadRequestException('Invalid TOTP code');

    await this.prisma.adminUser.update({
      where: { id: adminId },
      data: { totpEnabled: true },
    });

    return { totpEnabled: true };
  }
}
