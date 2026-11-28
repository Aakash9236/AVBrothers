import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../core/database/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private config: ConfigService,
    private prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.get<string>('app.jwt.accessSecret'),
      ignoreExpiration: false,
    });
  }

  async validate(payload: { sub: string; type: string; roles?: string[]; requires2fa?: boolean }) {
    if (payload.requires2fa) throw new UnauthorizedException('2FA verification required');
    return { id: payload.sub, type: payload.type, roles: payload.roles };
  }
}
