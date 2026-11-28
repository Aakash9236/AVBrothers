import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private transporter: nodemailer.Transporter;

  constructor(private prisma: PrismaService, private config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.config.get<string>('app.email.host', 'localhost'),
      port: this.config.get<number>('app.email.port', 1025),
      auth: this.config.get<string>('app.email.user')
        ? {
            user: this.config.get<string>('app.email.user'),
            pass: this.config.get<string>('app.email.pass'),
          }
        : undefined,
    });
  }

  async sendEmail(to: string, subject: string, html: string) {
    const fromName = this.config.get<string>('app.email.fromName', 'AV Brothers');
    const fromAddress = this.config.get<string>('app.email.fromAddress', 'noreply@avbrand.com');
    try {
      await this.transporter.sendMail({
        from: `"${fromName}" <${fromAddress}>`,
        to,
        subject,
        html,
      });
    } catch (err) {
      this.logger.warn(`Email delivery failed (${to}): ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async subscribeBackInStock(userId: string, productId: string, email: string, variantId?: string) {
    const existing = await this.prisma.backInStockAlert.findFirst({
      where: { userId, productId, variantId: variantId ?? null },
    });
    if (existing) {
      return this.prisma.backInStockAlert.update({
        where: { id: existing.id },
        data: { email, notifiedAt: null },
      });
    }
    return this.prisma.backInStockAlert.create({
      data: { userId, productId, variantId: variantId ?? null, email },
    });
  }
}
