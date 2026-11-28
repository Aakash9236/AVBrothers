import { Injectable, BadRequestException, ConflictException, NotFoundException, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentMethod, Prisma } from '@prisma/client';
import * as crypto from 'crypto';
import { PrismaService } from '../../core/database/prisma.service';
import { CartService } from '../cart/cart.service';
import { InventoryService } from '../inventory/inventory.service';
import { PaymentsService } from '../payments/payments.service';
import { GstTaxService } from '../pricing/gst-tax.service';
import { BillingSettingsService, DEFAULT_BILLING_CONFIG } from '../pricing/billing-settings.service';
import { OutboxService } from '../outbox/outbox.service';
import { generateOrderNumber } from '../../shared/utils/order-number.util';

@Injectable()
export class CheckoutService {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private cart: CartService,
    private inventory: InventoryService,
    private payments: PaymentsService,
    private gstTax: GstTaxService,
    private outbox: OutboxService,
    @Optional() private billingSettings?: BillingSettingsService,
  ) {}

  async validateCheckout(userId: string) {
    const cartSummary = await this.cart.getOrCreateCart(userId);
    if (cartSummary.items.length === 0) {
      throw new BadRequestException('Your cart is empty');
    }

    for (const item of cartSummary.items) {
      if (item.quantityAvailable < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for ${item.productTitle} (${item.variantTitle})`,
        );
      }
    }

    return cartSummary;
  }

  async placeOrder(
    userId: string,
    dto: { addressId: string; paymentMethod: PaymentMethod; notes?: string },
    idempotencyKey?: string,
  ) {
    const requestHash = crypto
      .createHash('sha256')
      .update(JSON.stringify({ userId, addressId: dto.addressId, paymentMethod: dto.paymentMethod, notes: dto.notes ?? null }))
      .digest('hex');

    if (idempotencyKey) {
      const existingIdemp = await this.prisma.idempotencyRecord.findUnique({
        where: { key: idempotencyKey },
      });
      if (existingIdemp) {
        if (existingIdemp.userId !== userId || existingIdemp.requestHash !== requestHash) {
          throw new ConflictException('Idempotency key already used with different request parameters');
        }
        return existingIdemp.responseBody;
      }
    }

    const address = await this.prisma.address.findFirst({
      where: { id: dto.addressId, userId },
    });
    if (!address) throw new NotFoundException('Shipping address not found');

    const cartSummary = await this.validateCheckout(userId);

    const billingCfg = this.billingSettings
      ? await this.billingSettings.getBillingConfig()
      : DEFAULT_BILLING_CONFIG;

    const isCod = dto.paymentMethod === PaymentMethod.COD;
    if (isCod) {
      const codEnabled = billingCfg.codEnabled ?? this.config.get<boolean>('app.cod.enabled', true);
      const maxCod = billingCfg.maxCodOrderValuePaise ?? this.config.get<number>('app.cod.maxOrderValuePaise', 500000);
      if (!codEnabled) throw new BadRequestException('Cash on Delivery is currently disabled');
      if (cartSummary.totalPaise > maxCod) {
        throw new BadRequestException(`COD is only available for orders up to ₹${maxCod / 100}`);
      }
    }

    const codFeePaise = isCod ? (cartSummary.codFeePaise ?? billingCfg.codFeePaise) : 0;
    const finalTotalPaise = cartSummary.totalPaise + codFeePaise;

    const orderNumber = generateOrderNumber();
    const invoiceNumber = `INV-${orderNumber}`;

    let totalTaxPaise = 0;
    let cgstTotal = 0;
    let sgstTotal = 0;
    let igstTotal = 0;
    const itemTaxes = cartSummary.items.map((item) => {
      const tax = this.gstTax.calculateInclusiveGst(item.totalPaise, item.quantity, address.state, {
        lowValueGstPercent: billingCfg.lowValueGstPercent,
        highValueGstPercent: billingCfg.highValueGstPercent,
        gstThresholdPaise: billingCfg.gstThresholdPaise,
      });
      totalTaxPaise += tax.totalTaxPaise;
      cgstTotal += tax.cgstPaise;
      sgstTotal += tax.sgstPaise;
      igstTotal += tax.igstPaise;
      return tax.totalTaxPaise;
    });

    const order = await this.prisma.$transaction(async (tx) => {
      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          invoiceNumber,
          userId,
          status: isCod ? 'CONFIRMED' : 'PENDING_PAYMENT',
          paymentMethod: dto.paymentMethod,
          paymentStatus: 'PENDING',
          shippingAddress: address as unknown as Prisma.InputJsonValue,
          subtotalPaise: cartSummary.subtotalPaise,
          discountPaise: cartSummary.discountPaise,
          shippingPaise: cartSummary.shippingPaise,
          taxPaise: totalTaxPaise,
          taxBreakdown: {
            cgstPaise: cgstTotal,
            sgstPaise: sgstTotal,
            igstPaise: igstTotal,
            platformFeePaise: cartSummary.platformFeePaise ?? 0,
            codFeePaise,
            totalMrpPaise: cartSummary.totalMrpPaise ?? cartSummary.subtotalPaise,
            mrpDiscountPaise: cartSummary.mrpDiscountPaise ?? 0,
            totalSavingsPaise: cartSummary.totalSavingsPaise ?? cartSummary.discountPaise,
          } as Prisma.InputJsonValue,
          totalPaise: finalTotalPaise,
          couponCode: cartSummary.couponCode,
          couponDiscountPaise: cartSummary.couponDiscountPaise,
          offerDiscountPaise: cartSummary.offerDiscountPaise,
          notes: dto.notes,
          items: {
            create: cartSummary.items.map((item, idx) => ({
              productId: item.productId,
              variantId: item.variantId,
              productTitle: item.productTitle,
              variantTitle: item.variantTitle,
              sku: item.sku,
              imageUrl: item.imageUrl,
              quantity: item.quantity,
              unitPricePaise: item.unitPricePaise,
              mrpPaise: item.mrpPaise,
              taxPaise: itemTaxes[idx] ?? 0,
              totalPaise: item.totalPaise,
            })),
          },
          timeline: {
            create: {
              status: isCod ? 'CONFIRMED' : 'PENDING_PAYMENT',
              note: isCod ? 'COD order confirmed' : 'Order initiated, awaiting payment',
            },
          },
        },
        include: { items: true },
      });

      await this.inventory.reserveStockInTx(
        tx,
        cartSummary.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        createdOrder.id,
      );

      if (isCod) {
        await this.inventory.fulfillOrderReservationsInTx(tx, createdOrder.id);
        await this.outbox.publishInTx(tx, {
          aggregateType: 'Order',
          aggregateId: createdOrder.id,
          eventType: 'ORDER_CONFIRMED',
          payload: { orderId: createdOrder.id, orderNumber },
        });
      }

      if (cartSummary.couponCode) {
        const coupon = await tx.coupon.findUnique({ where: { code: cartSummary.couponCode } });
        if (coupon) {
          // Atomic usageLimit enforcement inside transaction
          const updatedCount = await tx.$executeRaw`
            UPDATE coupons
            SET usage_count = usage_count + 1
            WHERE id = ${coupon.id}::uuid
              AND (usage_limit IS NULL OR usage_count < usage_limit)
          `;
          if (updatedCount === 0) {
            throw new BadRequestException('Coupon usage limit reached');
          }
          await tx.couponUsage.create({
            data: { couponId: coupon.id, userId, orderId: createdOrder.id },
          });
        }
      }

      await tx.cartItem.deleteMany({ where: { cartId: cartSummary.id } });
      await tx.cart.update({ where: { id: cartSummary.id }, data: { couponId: null } });

      return createdOrder;
    });

    let responsePayload: { order: typeof order; razorpayOrder: { id: string; amount: number; currency: string } | null };

    if (isCod) {
      responsePayload = { order, razorpayOrder: null };
    } else {
      try {
        const rzpOrder = await this.payments.createRazorpayOrder(order.totalPaise, order.orderNumber);
        await this.prisma.payment.create({
          data: {
            orderId: order.id,
            provider: 'razorpay',
            providerOrderId: rzpOrder.id,
            amountPaise: order.totalPaise,
            status: 'PENDING',
            idempotencyKey: idempotencyKey || crypto.randomUUID(),
          },
        });
        responsePayload = { order, razorpayOrder: rzpOrder };
      } catch (err) {
        // Compensate: mark order PAYMENT_FAILED and release reserved inventory + coupon
        await this.prisma.$transaction(async (tx) => {
          await tx.order.update({
            where: { id: order.id },
            data: { status: 'PAYMENT_FAILED', paymentStatus: 'FAILED' },
          });
          await tx.orderTimeline.create({
            data: { orderId: order.id, status: 'PAYMENT_FAILED', note: 'Payment gateway initialization failed' },
          });
          await this.inventory.releaseOrderReservationsInTx(tx, order.id);
          await this.releaseCouponUsageInTx(tx, order.id);
        });
        throw err;
      }
    }

    if (idempotencyKey) {
      await this.prisma.idempotencyRecord
        .create({
          data: {
            key: idempotencyKey,
            userId,
            requestHash,
            responseBody: responsePayload as unknown as Prisma.InputJsonValue,
            statusCode: 201,
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          },
        })
        .catch(() => {});
    }

    return responsePayload;
  }

  private async releaseCouponUsageInTx(tx: Prisma.TransactionClient, orderId: string) {
    const usages = await tx.couponUsage.findMany({ where: { orderId } });
    for (const usage of usages) {
      await tx.coupon.updateMany({
        where: { id: usage.couponId, usageCount: { gt: 0 } },
        data: { usageCount: { decrement: 1 } },
      });
    }
    if (usages.length > 0) {
      await tx.couponUsage.deleteMany({ where: { orderId } });
    }
  }
}
