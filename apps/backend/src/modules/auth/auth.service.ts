import {
  Injectable, UnauthorizedException, BadRequestException,
  ConflictException, NotFoundException, ForbiddenException, Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../core/database/prisma.service';
import { RedisService } from '../../core/redis/redis.service';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { CACHE_KEYS, CACHE_TTL } from '../../shared/constants/cache-keys';
import type { User } from '@prisma/client';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly BCRYPT_ROUNDS = 12;
  private readonly DISPOSABLE_DOMAINS = new Set([
    'mailinator.com',
    'tempmail.com',
    'temp-mail.org',
    '10minutemail.com',
    'guerrillamail.com',
    'yopmail.com',
    'trashmail.com',
    'sharklasers.com',
    'getnada.com',
    'dispostable.com',
    'fakeinbox.com',
    'maildrop.cc',
    'throwawaymail.com',
    'mintemail.com',
  ]);

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
    private redis: RedisService,
  ) {}

  private normalizeAndValidateEmail(rawEmail: string): string {
    const email = rawEmail.trim().toLowerCase();
    const parts = email.split('@');
    if (parts.length !== 2) {
      throw new BadRequestException('Invalid email address');
    }
    const [local, domain] = parts as [string, string];
    if (this.DISPOSABLE_DOMAINS.has(domain)) {
      throw new BadRequestException('Disposable or temporary email addresses are not permitted');
    }
    if (local.includes('+')) {
      throw new BadRequestException('Email sub-addressing (+aliases) is not permitted for registration');
    }
    return email;
  }

  // ─── Customer Registration (Verified Onboarding) ──────────
  async register(dto: RegisterDto) {
    // 1. Anti-bot honeypot & velocity check
    if (dto.website && dto.website.trim().length > 0) {
      throw new BadRequestException('Registration rejected');
    }
    if (dto.formStartedAt && Date.now() - dto.formStartedAt < 1200) {
      throw new BadRequestException('Please complete the form before submitting');
    }

    const email = this.normalizeAndValidateEmail(dto.email);
    const phone = dto.phone?.trim() || undefined;
    const name = dto.name.trim();

    const existingEmail = await this.prisma.user.findUnique({ where: { email } });
    if (existingEmail && existingEmail.emailVerified) {
      throw new ConflictException('An account with these details already exists');
    }

    if (phone) {
      const existingPhone = await this.prisma.user.findUnique({ where: { phone } });
      if (existingPhone && existingPhone.id !== existingEmail?.id) {
        throw new ConflictException('An account with these details already exists');
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, this.BCRYPT_ROUNDS);

    const user = existingEmail
      ? await this.prisma.user.update({
          where: { id: existingEmail.id },
          data: { name, phone, passwordHash },
        })
      : await this.prisma.user.create({
          data: {
            name,
            email,
            phone,
            passwordHash,
            emailVerified: false,
          },
        });

    await this.sendEmailOtp(user.id, email, 'EMAIL_VERIFY');

    return {
      requiresVerification: true,
      email,
      message: 'Verification code sent to your email. Please verify to activate your account.',
    };
  }

  async verifyRegistration(rawEmail: string, otp: string) {
    const email = rawEmail.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new BadRequestException('Invalid verification request');
    }

    const record = await this.prisma.otpRecord.findFirst({
      where: {
        userId: user.id,
        target: email,
        purpose: 'EMAIL_VERIFY',
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record || record.attempts >= 5) {
      throw new BadRequestException('Verification code expired or too many failed attempts');
    }

    const valid = await bcrypt.compare(otp.trim(), record.otp);
    if (!valid) {
      await this.prisma.otpRecord.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('Invalid verification code');
    }

    const [, updatedUser] = await Promise.all([
      this.prisma.otpRecord.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      this.prisma.user.update({ where: { id: user.id }, data: { emailVerified: true } }),
    ]);

    const tokens = await this.generateTokens(updatedUser.id, 'user');
    return { user: this.sanitizeUser(updatedUser), ...tokens };
  }

  async resendRegistrationOtp(rawEmail: string) {
    const email = rawEmail.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.emailVerified) {
      return { message: 'If the account is pending verification, a new code has been sent.' };
    }
    await this.sendEmailOtp(user.id, email, 'EMAIL_VERIFY');
    return { message: 'If the account is pending verification, a new code has been sent.' };
  }

  // ─── Login ───────────────────────────────────────────────
  async login(dto: LoginDto) {
    let user: User | null = null;

    if (dto.email) {
      user = await this.prisma.user.findUnique({ where: { email: dto.email.trim().toLowerCase() } });
    } else if (dto.phone) {
      user = await this.prisma.user.findUnique({ where: { phone: dto.phone.trim() } });
    }

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new ForbiddenException('Account has been deactivated');
    }

    if (user.email && !user.emailVerified) {
      throw new ForbiddenException('Please verify your email address before signing in');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.generateTokens(user.id, 'user');
    return { user: this.sanitizeUser(user), ...tokens };
  }

  // ─── Token Management ────────────────────────────────────
  async generateTokens(userId: string, type: 'user' | 'admin', roles?: string[]) {
    const user = type === 'user'
      ? await this.prisma.user.findUnique({ where: { id: userId }, select: { email: true, phone: true } })
      : await this.prisma.adminUser.findUnique({ where: { id: userId }, select: { email: true } });

    const payload = { sub: userId, type, ...(roles && { roles }) };
    
    const accessToken = this.jwt.sign(payload, {
      secret: this.config.get<string>('app.jwt.accessSecret'),
      expiresIn: this.config.get<string>('app.jwt.accessExpiry', '15m'),
    });

    const refreshTokenRaw = crypto.randomBytes(64).toString('hex');
    const refreshTokenHash = crypto.createHash('sha256').update(refreshTokenRaw).digest('hex');
    const family = crypto.randomBytes(16).toString('hex');

    const expiryDays = 7;
    const expiresAt = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000);

    if (type === 'user') {
      await this.prisma.refreshToken.create({
        data: { tokenHash: refreshTokenHash, userId, expiresAt, family },
      });
    }

    return { accessToken, refreshToken: refreshTokenRaw };
  }

  async refreshTokens(refreshTokenRaw: string) {
    const hash = crypto.createHash('sha256').update(refreshTokenRaw).digest('hex');
    const token = await this.prisma.refreshToken.findUnique({ where: { tokenHash: hash } });

    if (!token) throw new UnauthorizedException('Invalid refresh token');
    if (token.revokedAt) {
      // Token reuse detected — revoke all tokens in the family
      await this.prisma.refreshToken.updateMany({
        where: { family: token.family! },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Token reuse detected. Please log in again.');
    }
    if (token.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    // Rotate: revoke old token
    await this.prisma.refreshToken.update({
      where: { id: token.id },
      data: { revokedAt: new Date() },
    });

    return this.generateTokens(token.userId, 'user');
  }

  async logout(refreshTokenRaw: string) {
    const hash = crypto.createHash('sha256').update(refreshTokenRaw).digest('hex');
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: hash },
      data: { revokedAt: new Date() },
    });
  }

  // ─── Password Reset ──────────────────────────────────────
  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) return; // Don't reveal if email exists

    await this.sendEmailOtp(user.id, dto.email, 'PASSWORD_RESET');
  }

  async resetPassword(dto: ResetPasswordDto) {
    const otpRecord = await this.prisma.otpRecord.findFirst({
      where: {
        target: dto.email,
        purpose: 'PASSWORD_RESET',
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) throw new BadRequestException('Invalid or expired OTP');

    const isValid = await bcrypt.compare(dto.otp, otpRecord.otp);
    if (!isValid) {
      await this.prisma.otpRecord.update({
        where: { id: otpRecord.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('Invalid OTP');
    }

    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new NotFoundException('User not found');

    const passwordHash = await bcrypt.hash(dto.newPassword, this.BCRYPT_ROUNDS);
    await Promise.all([
      this.prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
      this.prisma.otpRecord.update({ where: { id: otpRecord.id }, data: { usedAt: new Date() } }),
      this.prisma.refreshToken.updateMany({
        where: { userId: user.id },
        data: { revokedAt: new Date() },
      }),
    ]);
  }

  // ─── OTP Management ──────────────────────────────────────
  async sendEmailOtp(userId: string, email: string, purpose: 'EMAIL_VERIFY' | 'PASSWORD_RESET' | 'LOGIN') {
    const otp = this.generateOtp();
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await this.prisma.otpRecord.create({
      data: { userId, target: email, otp: otpHash, purpose, expiresAt },
    });

    // TODO: Send via email (NotificationsModule)
    if (this.config.get('NODE_ENV') === 'development') {
      this.logger.log(`📧 OTP for ${email}: ${otp}`);
    }

    return otp;
  }

  async verifyEmailOtp(userId: string, email: string, otp: string, purpose: 'EMAIL_VERIFY') {
    const record = await this.prisma.otpRecord.findFirst({
      where: { target: email, purpose, usedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });

    if (!record || !(await bcrypt.compare(otp, record.otp))) {
      throw new BadRequestException('Invalid or expired OTP');
    }

    await Promise.all([
      this.prisma.otpRecord.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      this.prisma.user.update({ where: { id: userId }, data: { emailVerified: true } }),
    ]);

    return { verified: true };
  }

  async sendPhoneOtp(phone: string) {
    const otp = this.generateOtp();
    // Store in Redis for fast access (phone OTPs are transient)
    await this.redis.set(
      CACHE_KEYS.OTP(phone, 'PHONE_VERIFY'),
      otp,
      CACHE_TTL.OTP,
    );
    // TODO: Send via MSG91
    if (this.config.get('NODE_ENV') === 'development') {
      this.logger.log(`📱 SMS OTP for ${phone}: ${otp}`);
    }
  }

  async verifyPhoneOtp(userId: string, phone: string, otp: string) {
    const storedOtp = await this.redis.get(CACHE_KEYS.OTP(phone, 'PHONE_VERIFY'));
    if (!storedOtp || storedOtp !== otp) {
      throw new BadRequestException('Invalid or expired OTP');
    }

    await Promise.all([
      this.redis.del(CACHE_KEYS.OTP(phone, 'PHONE_VERIFY')),
      this.prisma.user.update({ where: { id: userId }, data: { phoneVerified: true } }),
    ]);

    return { verified: true };
  }

  // ─── Admin Auth ──────────────────────────────────────────
  async adminLogin(email: string, password: string) {
    const admin = await this.prisma.adminUser.findUnique({
      where: { email },
      include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
    });

    if (!admin) throw new UnauthorizedException('Invalid credentials');
    if (!admin.isActive) throw new ForbiddenException('Account deactivated');

    const isValid = await bcrypt.compare(password, admin.passwordHash);
    if (!isValid) throw new UnauthorizedException('Invalid credentials');

    // If 2FA is enabled, return a partial token
    if (admin.totpEnabled) {
      const partialToken = this.jwt.sign(
        { sub: admin.id, type: 'admin', requires2fa: true },
        { secret: this.config.get<string>('app.jwt.accessSecret'), expiresIn: '5m' },
      );
      return { requires2fa: true, partialToken };
    }

    const roles = admin.roles.map((ar) => ar.role.name);
    const tokens = await this.generateTokens(admin.id, 'admin', roles);

    await this.prisma.adminUser.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    return { requires2fa: false, admin: this.sanitizeAdmin(admin), ...tokens };
  }

  async verifyAdminTotp(partialToken: string, totpCode: string) {
    let payload: { sub: string; type: string; requires2fa?: boolean };
    try {
      payload = this.jwt.verify(partialToken, {
        secret: this.config.get<string>('app.jwt.accessSecret'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired 2FA session');
    }

    if (payload.type !== 'admin' || !payload.requires2fa) {
      throw new UnauthorizedException('Invalid 2FA token');
    }

    const admin = await this.prisma.adminUser.findUnique({
      where: { id: payload.sub },
      include: { roles: { include: { role: true } } },
    });
    if (!admin || !admin.totpSecret) throw new UnauthorizedException('Admin 2FA not configured');

    const speakeasy = await import('speakeasy');
    const verified = speakeasy.totp.verify({
      secret: admin.totpSecret,
      encoding: 'base32',
      token: totpCode,
      window: 1,
    });
    if (!verified) throw new UnauthorizedException('Invalid TOTP code');

    const roles = admin.roles.map((ar) => ar.role.name);
    const tokens = await this.generateTokens(admin.id, 'admin', roles);

    await this.prisma.adminUser.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    return { admin: this.sanitizeAdmin(admin), ...tokens };
  }

  // ─── Helpers ─────────────────────────────────────────────
  private generateOtp(): string {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  sanitizeUser(user: User) {
    const { passwordHash, ...safe } = user;
    return safe;
  }

  private sanitizeAdmin(admin: { id: string; email: string; name: string; avatarUrl: string | null; roles: { role: { name: string } }[] }) {
    return {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      avatarUrl: admin.avatarUrl,
      roles: admin.roles.map((ar) => ar.role.name),
    };
  }

  async validateUser(identifier: string, password: string): Promise<User | null> {
    const user = await this.prisma.user.findFirst({
      where: { OR: [{ email: identifier }, { phone: identifier }] },
    });
    if (!user || !user.passwordHash) return null;
    const valid = await bcrypt.compare(password, user.passwordHash);
    return valid ? user : null;
  }
}
