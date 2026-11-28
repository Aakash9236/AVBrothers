import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { OrderStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../core/database/prisma.service';
import { InventoryService } from '../inventory/inventory.service';
import { AuditService } from '../audit/audit.service';
import { createPaginatedResponse } from '../../shared/dto/pagination.dto';

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: ['CONFIRMED', 'PAYMENT_FAILED', 'CANCELLED'],
  PAYMENT_FAILED: ['PENDING_PAYMENT', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'SHIPPED', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'CANCELLED'],
  DELIVERED: ['RETURN_REQUESTED'],
  CANCELLED: [],
  RETURN_REQUESTED: ['RETURNED', 'DELIVERED'],
  RETURNED: [],
};

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private inventory: InventoryService,
    private audit: AuditService,
  ) {}

  async listUserOrders(userId: string, page = 1, limit = 10) {
    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        where: { userId },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { items: true, shipments: true },
      }),
      this.prisma.order.count({ where: { userId } }),
    ]);
    return createPaginatedResponse(items, total, page, limit);
  }

  async getUserOrder(userId: string, orderNumber: string) {
    const order = await this.prisma.order.findFirst({
      where: { orderNumber, userId },
      include: {
        items: true,
        payment: true,
        shipments: true,
        timeline: { orderBy: { createdAt: 'asc' } },
        returns: true,
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async cancelUserOrder(userId: string, orderId: string, reason: string) {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, userId } });
    if (!order) throw new NotFoundException('Order not found');

    if (!['PENDING_PAYMENT', 'CONFIRMED', 'PROCESSING'].includes(order.status)) {
      throw new BadRequestException('Order cannot be cancelled at this stage');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: orderId },
        data: { status: 'CANCELLED', cancelReason: reason },
      });
      await tx.orderTimeline.create({
        data: { orderId, status: 'CANCELLED', note: reason, performedBy: userId },
      });
      await this.inventory.releaseOrderReservationsInTx(tx, orderId);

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

      return updated;
    });
  }

  // ─── Admin ─────────────────────────────────────────────────
  async listAdmin(page = 1, limit = 20, status?: OrderStatus, q?: string) {
    const where: Prisma.OrderWhereInput = {};
    if (status) where.status = status;
    if (q) {
      where.OR = [
        { orderNumber: { contains: q, mode: 'insensitive' } },
        { user: { email: { contains: q, mode: 'insensitive' } } },
        { user: { name: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          items: true,
          payment: { select: { status: true, providerOrderId: true, providerPaymentId: true } },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return createPaginatedResponse(items, total, page, limit);
  }

  async getAdminOrder(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        items: true,
        payment: { include: { refunds: true } },
        shipments: true,
        timeline: { orderBy: { createdAt: 'asc' } },
        returns: { include: { items: true } },
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async updateStatus(id: string, status: OrderStatus, note: string | undefined, adminUserId: string) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');

    if (order.status !== status) {
      const allowed = ALLOWED_ORDER_TRANSITIONS[order.status] ?? [];
      if (!allowed.includes(status)) {
        throw new BadRequestException(`Invalid order status transition: ${order.status} -> ${status}`);
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const res = await tx.order.update({
        where: { id },
        data: {
          status,
          ...(status === 'DELIVERED' && !order.deliveredAt ? { deliveredAt: new Date() } : {}),
        },
      });
      await tx.orderTimeline.create({
        data: { orderId: id, status, note, performedBy: adminUserId },
      });
      return res;
    });

    await this.audit.log({
      adminUserId,
      action: 'ORDER_STATUS_CHANGE',
      resource: 'orders',
      resourceId: id,
      oldValues: { status: order.status },
      newValues: { status, note },
    });

    return updated;
  }
}
