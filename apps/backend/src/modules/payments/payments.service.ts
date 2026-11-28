import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import Razorpay from 'razorpay';
import { PrismaService } from '../../core/database/prisma.service';
import { InventoryService } from '../inventory/inventory.service';
import { OutboxService } from '../outbox/outbox.service';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private razorpay: Razorpay | null = null;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private inventory: InventoryService,
    private outbox: OutboxService,
  ) {
    const keyId = this.config.get<string>('app.razorpay.keyId');
    const keySecret = this.config.get<string>('app.razorpay.keySecret');
    if (keyId && keySecret && !keyId.includes('xxxx')) {
      this.razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    }
  }

  async createRazorpayOrder(amountPaise: number, receipt: string): Promise<{ id: string; amount: number; currency: string }> {
    if (!this.razorpay) {
      // Development/test-mode fallback structure when credentials are not yet configured
      this.logger.warn('Razorpay credentials not configured; returning test-mode order ID');
      return { id: `order_test_${Date.now()}`, amount: amountPaise, currency: 'INR' };
    }
    const order = await this.razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
    });
    return { id: order.id, amount: Number(order.amount), currency: order.currency };
  }

  async verifyClientPayment(dto: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }) {
    const secret = this.config.get<string>('app.razorpay.keySecret');
    if (!secret) throw new BadRequestException('Razorpay secret not configured');

    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${dto.razorpayOrderId}|${dto.razorpayPaymentId}`)
      .digest('hex');

    if (!this.timingSafeCompare(expectedSignature, dto.razorpaySignature)) {
      throw new BadRequestException('Invalid payment signature');
    }

    const payment = await this.prisma.payment.findUnique({
      where: { providerOrderId: dto.razorpayOrderId },
      include: { order: true },
    });
    if (!payment) throw new NotFoundException('Payment record not found');

    if (payment.status === 'CAPTURED') {
      return { verified: true, orderNumber: payment.order.orderNumber };
    }

    await this.capturePaymentAndConfirmOrder(
      payment.id,
      payment.orderId,
      dto.razorpayPaymentId,
      dto.razorpaySignature,
    );

    return { verified: true, orderNumber: payment.order.orderNumber };
  }

  async handleRazorpayWebhook(rawBody: string, signature: string, headerEventId?: string) {
    const webhookSecret = this.config.get<string>('app.razorpay.webhookSecret');
    if (!webhookSecret) throw new BadRequestException('Webhook secret not configured');

    const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
    if (!this.timingSafeCompare(expected, signature)) {
      throw new BadRequestException('Invalid webhook signature');
    }

    const event = JSON.parse(rawBody) as {
      event: string;
      payload?: {
        payment?: { entity?: { id: string; order_id: string; error_description?: string } };
        refund?: { entity?: { id: string; payment_id: string; amount: number } };
      };
    };

    const paymentEntity = event.payload?.payment?.entity;
    const refundEntity = event.payload?.refund?.entity;
    const dedupEventId =
      headerEventId ||
      `${event.event}:${paymentEntity?.id || refundEntity?.id || crypto.createHash('sha256').update(rawBody).digest('hex')}`;

    try {
      await this.prisma.processedWebhookEvent.create({
        data: {
          provider: 'razorpay',
          eventId: dedupEventId,
          eventType: event.event,
          payload: event as unknown as object,
        },
      });
    } catch (err: unknown) {
      if ((err as { code?: string })?.code === 'P2002') {
        return { received: true, duplicate: true };
      }
      throw err;
    }

    if (refundEntity && event.event === 'refund.processed') {
      await this.prisma.refund.updateMany({
        where: { providerRefundId: refundEntity.id },
        data: { status: 'PROCESSED', processedAt: new Date() },
      });
      return { received: true };
    }

    if (!paymentEntity) return { received: true };

    const payment = await this.prisma.payment.findUnique({
      where: { providerOrderId: paymentEntity.order_id },
    });
    if (!payment) return { received: true };

    if (event.event === 'payment.captured' && payment.status !== 'CAPTURED') {
      await this.capturePaymentAndConfirmOrder(payment.id, payment.orderId, paymentEntity.id);
    } else if (event.event === 'payment.failed' && payment.status === 'PENDING') {
      await this.prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: 'FAILED',
            failureReason: paymentEntity.error_description ?? 'Payment failed',
            webhookReceivedAt: new Date(),
          },
        });
        await tx.order.update({
          where: { id: payment.orderId },
          data: { status: 'PAYMENT_FAILED', paymentStatus: 'FAILED' },
        });
        await tx.orderTimeline.create({
          data: { orderId: payment.orderId, status: 'PAYMENT_FAILED', note: paymentEntity.error_description },
        });
        await this.inventory.releaseOrderReservationsInTx(tx, payment.orderId);
      });
    }

    return { received: true };
  }

  private timingSafeCompare(a: string, b: string): boolean {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  }

  private async capturePaymentAndConfirmOrder(
    paymentId: string,
    orderId: string,
    providerPaymentId: string,
    providerSignature?: string,
  ) {
    await this.prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: 'CAPTURED',
          providerPaymentId,
          providerSignature,
          webhookReceivedAt: new Date(),
        },
      });
      await tx.order.update({
        where: { id: orderId },
        data: { status: 'CONFIRMED', paymentStatus: 'CAPTURED' },
      });
      await tx.orderTimeline.create({
        data: { orderId, status: 'CONFIRMED', note: 'Payment verified & captured' },
      });
      await tx.financialTransaction.create({
        data: {
          orderId,
          paymentId,
          type: 'CAPTURE',
          amountPaise: (await tx.payment.findUniqueOrThrow({ where: { id: paymentId } })).amountPaise,
          metadata: { providerPaymentId },
        },
      });
      await this.outbox.publishInTx(tx, {
        aggregateType: 'Order',
        aggregateId: orderId,
        eventType: 'ORDER_CONFIRMED',
        payload: { orderId, providerPaymentId },
      });
      await this.inventory.fulfillOrderReservationsInTx(tx, orderId);
    });
  }

  async processRefund(orderId: string, amountPaise?: number, reason?: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { orderId },
      include: { order: true, refunds: true },
    });
    if (!payment) throw new NotFoundException('Payment record not found for this order');
    if (payment.status !== 'CAPTURED' && payment.status !== 'PARTIALLY_REFUNDED') {
      throw new BadRequestException('Only captured payments can be refunded');
    }

    const refundedSoFar = payment.refunds
      .filter((r) => r.status === 'PROCESSED')
      .reduce((sum, r) => sum + r.amountPaise, 0);
    const maxRefundable = payment.amountPaise - refundedSoFar;
    const refundAmount = amountPaise ?? maxRefundable;

    if (refundAmount <= 0 || refundAmount > maxRefundable) {
      throw new BadRequestException(`Invalid refund amount. Maximum refundable: ₹${maxRefundable / 100}`);
    }

    let providerRefundId = `rfnd_test_${Date.now()}`;
    if (this.razorpay && payment.providerPaymentId) {
      const rzpRefund = await this.razorpay.payments.refund(payment.providerPaymentId, {
        amount: refundAmount,
        notes: reason ? { reason } : undefined,
      });
      providerRefundId = rzpRefund.id;
    }

    const totalRefunded = refundedSoFar + refundAmount;
    const newPaymentStatus = totalRefunded >= payment.amountPaise ? 'REFUNDED' : 'PARTIALLY_REFUNDED';

    return this.prisma.$transaction(async (tx) => {
      const refund = await tx.refund.create({
        data: {
          paymentId: payment.id,
          amountPaise: refundAmount,
          providerRefundId,
          status: 'PROCESSED',
          reason,
          processedAt: new Date(),
        },
      });
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: newPaymentStatus },
      });
      await tx.order.update({
        where: { id: orderId },
        data: { paymentStatus: newPaymentStatus },
      });
      await tx.orderTimeline.create({
        data: { orderId, status: payment.order.status, note: `Refund processed: ₹${refundAmount / 100}` },
      });
      await tx.financialTransaction.create({
        data: {
          orderId,
          paymentId: payment.id,
          refundId: refund.id,
          type: 'REFUND',
          amountPaise: refundAmount,
          metadata: { providerRefundId, reason },
        },
      });
      await this.outbox.publishInTx(tx, {
        aggregateType: 'Refund',
        aggregateId: refund.id,
        eventType: 'REFUND_PROCESSED',
        payload: { orderId, amountPaise: refundAmount },
      });
      return refund;
    });
  }
}
