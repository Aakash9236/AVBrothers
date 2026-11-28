import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { OutboxStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../core/database/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class OutboxService {
  private readonly logger = new Logger(OutboxService.name);

  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  async publishInTx(
    tx: Prisma.TransactionClient,
    params: {
      aggregateType: string;
      aggregateId: string;
      eventType: string;
      payload: Record<string, unknown>;
    },
  ) {
    return tx.outboxEvent.create({
      data: {
        aggregateType: params.aggregateType,
        aggregateId: params.aggregateId,
        eventType: params.eventType,
        payload: params.payload as Prisma.InputJsonValue,
        status: OutboxStatus.PENDING,
      },
    });
  }

  @Cron(CronExpression.EVERY_10_SECONDS)
  async dispatchPendingEvents() {
    const now = new Date();
    const events = await this.prisma.outboxEvent.findMany({
      where: {
        status: OutboxStatus.PENDING,
        OR: [{ nextRetryAt: null }, { nextRetryAt: { lte: now } }],
      },
      orderBy: { createdAt: 'asc' },
      take: 25,
    });

    for (const evt of events) {
      try {
        await this.handleEvent(evt.eventType, evt.payload as Record<string, unknown>);
        await this.prisma.outboxEvent.update({
          where: { id: evt.id },
          data: { status: OutboxStatus.DISPATCHED, dispatchedAt: new Date() },
        });
      } catch (err) {
        const nextRetry = evt.retryCount + 1;
        const isDead = nextRetry >= 5;
        await this.prisma.outboxEvent.update({
          where: { id: evt.id },
          data: {
            status: isDead ? OutboxStatus.FAILED : OutboxStatus.PENDING,
            retryCount: nextRetry,
            lastError: err instanceof Error ? err.message.slice(0, 480) : String(err),
            nextRetryAt: isDead ? null : new Date(Date.now() + Math.pow(2, nextRetry) * 5000),
          },
        });
        this.logger.warn(`Outbox event ${evt.id} (${evt.eventType}) failed (attempt ${nextRetry})`);
      }
    }
  }

  private async handleEvent(eventType: string, payload: Record<string, unknown>) {
    if (eventType === 'ORDER_CONFIRMED' && typeof payload['email'] === 'string') {
      await this.notifications.sendEmail(
        payload['email'],
        `AV Brothers — Order ${String(payload['orderNumber'] || '')} Confirmed`,
        `<p>Thank you for your order <strong>${String(payload['orderNumber'] || '')}</strong>.</p>`,
      );
    } else if (eventType === 'REFUND_PROCESSED' && typeof payload['email'] === 'string') {
      await this.notifications.sendEmail(
        payload['email'],
        `AV Brothers — Refund Processed`,
        `<p>Your refund of ₹${Number(payload['amountPaise'] || 0) / 100} has been processed.</p>`,
      );
    }
  }
}

