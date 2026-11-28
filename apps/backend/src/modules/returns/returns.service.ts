import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ReturnStatus, ReturnType, StockMovementType } from '@prisma/client';
import { PrismaService } from '../../core/database/prisma.service';
import { PaymentsService } from '../payments/payments.service';

@Injectable()
export class ReturnsService {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private payments: PaymentsService,
  ) {}

  async createReturnRequest(
    userId: string,
    dto: {
      orderId: string;
      type?: ReturnType;
      reason: string;
      reasonDetail?: string;
      items: { orderItemId: string; quantity: number; reason?: string }[];
    },
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id: dto.orderId, userId },
      include: { items: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.status !== 'DELIVERED') {
      throw new BadRequestException('Returns can only be requested for delivered orders');
    }

    const windowDays = this.config.get<number>('app.returns.windowDays', 7);
    const deliveredAnchor = order.deliveredAt ?? order.updatedAt;
    const cutoff = new Date(deliveredAnchor.getTime() + windowDays * 24 * 60 * 60 * 1000);
    if (new Date() > cutoff) {
      throw new BadRequestException(`Return window of ${windowDays} days has expired`);
    }

    return this.prisma.$transaction(async (tx) => {
      const req = await tx.returnRequest.create({
        data: {
          orderId: dto.orderId,
          userId,
          type: dto.type ?? ReturnType.RETURN,
          reason: dto.reason,
          reasonDetail: dto.reasonDetail,
          items: {
            create: dto.items.map((i) => ({
              orderItemId: i.orderItemId,
              quantity: i.quantity,
              reason: i.reason,
            })),
          },
        },
        include: { items: true },
      });

      await tx.order.update({
        where: { id: dto.orderId },
        data: { status: 'RETURN_REQUESTED' },
      });

      return req;
    });
  }

  getUserReturns(userId: string) {
    return this.prisma.returnRequest.findMany({
      where: { userId },
      include: { items: { include: { orderItem: true } }, order: { select: { orderNumber: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  listAdmin(status?: ReturnStatus) {
    return this.prisma.returnRequest.findMany({
      where: status ? { status } : undefined,
      include: { items: { include: { orderItem: true } }, order: { select: { orderNumber: true, totalPaise: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateReturnStatus(id: string, status: ReturnStatus, adminNotes?: string, restoreInventory = false) {
    const req = await this.prisma.returnRequest.findUnique({
      where: { id },
      include: { items: { include: { orderItem: true } } },
    });
    if (!req) throw new NotFoundException('Return request not found');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.returnRequest.update({
        where: { id },
        data: {
          status,
          adminNotes,
          resolvedAt: ['REFUNDED', 'EXCHANGED', 'REJECTED'].includes(status) ? new Date() : undefined,
        },
      });

      if (restoreInventory && (status === 'RECEIVED' || status === 'REFUNDED')) {
        for (const item of req.items) {
          const inv = await tx.inventory.findUnique({ where: { variantId: item.orderItem.variantId } });
          if (inv) {
            const newOnHand = inv.quantityOnHand + item.quantity;
            const newAvailable = newOnHand - inv.quantityReserved;
            await tx.inventory.update({
              where: { id: inv.id },
              data: {
                quantityOnHand: newOnHand,
                quantityAvailable: newAvailable,
                quantityReturned: { increment: item.quantity },
              },
            });
            await tx.stockMovement.create({
              data: {
                inventoryId: inv.id,
                type: StockMovementType.RETURNED,
                quantity: item.quantity,
                balanceAfter: newAvailable,
                referenceType: 'RETURN',
                referenceId: id,
                reason: 'Inventory restored from return',
              },
            });
          }
        }
      }

      return updated;
    });
  }

  async approveAndRefund(id: string, adminNotes?: string) {
    const req = await this.prisma.returnRequest.findUnique({
      where: { id },
      include: { order: { include: { payment: true } }, items: { include: { orderItem: true } } },
    });
    if (!req) throw new NotFoundException('Return request not found');

    const refundAmount = req.items.reduce((sum, i) => sum + i.orderItem.totalPaise, 0);
    if (req.order.payment && req.order.payment.status === 'CAPTURED') {
      await this.payments.processRefund(req.orderId, refundAmount, req.reason);
    }

    return this.updateReturnStatus(id, ReturnStatus.REFUNDED, adminNotes, true);
  }
}
