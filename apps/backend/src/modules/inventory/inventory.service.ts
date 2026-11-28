import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { Prisma, StockMovementType } from '@prisma/client';
import { PrismaService } from '../../core/database/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private audit: AuditService,
  ) {}

  /**
   * Atomically reserve stock for checkout inside an existing Prisma transaction.
   * Uses SELECT ... FOR UPDATE to prevent race conditions / overselling.
   */
  async reserveStockInTx(
    tx: Prisma.TransactionClient,
    items: { variantId: string; quantity: number }[],
    orderId: string,
  ): Promise<void> {
    const reservationMinutes = this.config.get<number>('app.inventory.reservationMinutes', 15);
    const expiresAt = new Date(Date.now() + reservationMinutes * 60 * 1000);

    // Sort variantIds deterministically to avoid deadlocks
    const sorted = [...items].sort((a, b) => a.variantId.localeCompare(b.variantId));

    for (const item of sorted) {
      const rows = await tx.$queryRaw<
        { id: string; quantity_on_hand: number; quantity_reserved: number; quantity_available: number }[]
      >`
        SELECT id, quantity_on_hand, quantity_reserved, quantity_available
        FROM inventory
        WHERE variant_id = ${item.variantId}::uuid
        FOR UPDATE
      `;

      const inv = rows[0];
      if (!inv) throw new NotFoundException(`Inventory not found for variant ${item.variantId}`);
      if (inv.quantity_available < item.quantity) {
        throw new BadRequestException(`Insufficient stock for variant ${item.variantId}`);
      }

      const newReserved = inv.quantity_reserved + item.quantity;
      const newAvailable = inv.quantity_on_hand - newReserved;

      await tx.inventory.update({
        where: { id: inv.id },
        data: {
          quantityReserved: newReserved,
          quantityAvailable: newAvailable,
        },
      });

      await tx.inventoryReservation.create({
        data: {
          inventoryId: inv.id,
          orderId,
          quantity: item.quantity,
          expiresAt,
          status: 'ACTIVE',
        },
      });

      await tx.stockMovement.create({
        data: {
          inventoryId: inv.id,
          type: StockMovementType.RESERVED,
          quantity: item.quantity,
          balanceAfter: newAvailable,
          referenceType: 'ORDER',
          referenceId: orderId,
          reason: 'Stock reserved at checkout',
        },
      });
    }
  }

  /**
   * Fulfill reservation when order payment is captured or COD confirmed.
   */
  async fulfillOrderReservationsInTx(tx: Prisma.TransactionClient, orderId: string): Promise<void> {
    const reservations = await tx.inventoryReservation.findMany({
      where: { orderId, status: 'ACTIVE' },
    });

    for (const res of reservations) {
      const inv = await tx.inventory.findUniqueOrThrow({ where: { id: res.inventoryId } });
      const newOnHand = Math.max(0, inv.quantityOnHand - res.quantity);
      const newReserved = Math.max(0, inv.quantityReserved - res.quantity);
      const newAvailable = newOnHand - newReserved;

      await tx.inventory.update({
        where: { id: inv.id },
        data: {
          quantityOnHand: newOnHand,
          quantityReserved: newReserved,
          quantityAvailable: newAvailable,
          quantitySold: { increment: res.quantity },
        },
      });

      await tx.inventoryReservation.update({
        where: { id: res.id },
        data: { status: 'FULFILLED' },
      });

      await tx.stockMovement.create({
        data: {
          inventoryId: inv.id,
          type: StockMovementType.OUT,
          quantity: res.quantity,
          balanceAfter: newAvailable,
          referenceType: 'ORDER',
          referenceId: orderId,
          reason: 'Order confirmed',
        },
      });
    }
  }

  /**
   * Release active reservations (on payment failure / cancellation / expiry).
   */
  async releaseOrderReservationsInTx(tx: Prisma.TransactionClient, orderId: string): Promise<void> {
    const reservations = await tx.inventoryReservation.findMany({
      where: { orderId, status: 'ACTIVE' },
    });

    for (const res of reservations) {
      const inv = await tx.inventory.findUniqueOrThrow({ where: { id: res.inventoryId } });
      const newReserved = Math.max(0, inv.quantityReserved - res.quantity);
      const newAvailable = inv.quantityOnHand - newReserved;

      await tx.inventory.update({
        where: { id: inv.id },
        data: {
          quantityReserved: newReserved,
          quantityAvailable: newAvailable,
        },
      });

      await tx.inventoryReservation.update({
        where: { id: res.id },
        data: { status: 'RELEASED' },
      });

      await tx.stockMovement.create({
        data: {
          inventoryId: inv.id,
          type: StockMovementType.RELEASED,
          quantity: res.quantity,
          balanceAfter: newAvailable,
          referenceType: 'ORDER',
          referenceId: orderId,
          reason: 'Reservation released',
        },
      });
    }
  }

  /**
   * Periodic cleanup of expired checkout reservations.
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async expireStaleReservations(): Promise<void> {
    const now = new Date();
    const expired = await this.prisma.inventoryReservation.findMany({
      where: { status: 'ACTIVE', expiresAt: { lt: now } },
      take: 100,
    });
    if (expired.length === 0) return;

    for (const res of expired) {
      try {
        await this.prisma.$transaction(async (tx) => {
          const current = await tx.inventoryReservation.findUnique({ where: { id: res.id } });
          if (!current || current.status !== 'ACTIVE') return;

          const inv = await tx.inventory.findUniqueOrThrow({ where: { id: res.inventoryId } });
          const newReserved = Math.max(0, inv.quantityReserved - res.quantity);
          const newAvailable = inv.quantityOnHand - newReserved;

          await tx.inventory.update({
            where: { id: inv.id },
            data: { quantityReserved: newReserved, quantityAvailable: newAvailable },
          });

          await tx.inventoryReservation.update({
            where: { id: res.id },
            data: { status: 'EXPIRED' },
          });

          await tx.stockMovement.create({
            data: {
              inventoryId: inv.id,
              type: StockMovementType.RELEASED,
              quantity: res.quantity,
              balanceAfter: newAvailable,
              referenceType: 'RESERVATION_EXPIRY',
              referenceId: res.orderId ?? undefined,
              reason: 'Checkout reservation expired',
            },
          });

          if (res.orderId) {
            const order = await tx.order.findUnique({ where: { id: res.orderId } });
            if (order && order.status === 'PENDING_PAYMENT') {
              await tx.order.update({
                where: { id: order.id },
                data: { status: 'PAYMENT_FAILED', paymentStatus: 'FAILED' },
              });
              await tx.orderTimeline.create({
                data: {
                  orderId: order.id,
                  status: 'PAYMENT_FAILED',
                  note: 'Payment window expired; inventory reservation released',
                },
              });
              const usages = await tx.couponUsage.findMany({ where: { orderId: order.id } });
              for (const usage of usages) {
                await tx.coupon.updateMany({
                  where: { id: usage.couponId, usageCount: { gt: 0 } },
                  data: { usageCount: { decrement: 1 } },
                });
              }
              if (usages.length > 0) {
                await tx.couponUsage.deleteMany({ where: { orderId: order.id } });
              }
            }
          }
        });
      } catch (err) {
        this.logger.error(`Failed to expire reservation ${res.id}`, err instanceof Error ? err.stack : String(err));
      }
    }
  }

  // ─── Admin Inventory Operations ────────────────────────────
  async listAdmin(page = 1, limit = 20, lowStockOnly = false) {
    const all = await this.prisma.inventory.findMany({
      include: {
        variant: {
          include: { product: { select: { id: true, title: true, slug: true } } },
        },
      },
      orderBy: { quantityAvailable: 'asc' },
    });

    const filtered = lowStockOnly
      ? all.filter((i) => i.quantityAvailable <= i.lowStockThreshold)
      : all;

    const start = (page - 1) * limit;
    return {
      items: filtered.slice(start, start + limit),
      total: filtered.length,
      page,
      limit,
    };
  }

  async adjustStock(
    variantId: string,
    dto: { quantity: number; type: 'IN' | 'ADJUSTMENT' | 'DAMAGED'; reason: string },
    adminUserId: string,
  ) {
    const updated = await this.prisma.$transaction(async (tx) => {
      const inv = await tx.inventory.findUnique({ where: { variantId } });
      if (!inv) throw new NotFoundException('Inventory record not found');

      let delta = dto.quantity;
      if (dto.type === 'DAMAGED') delta = -Math.abs(dto.quantity);

      const newOnHand = inv.quantityOnHand + delta;
      if (newOnHand < inv.quantityReserved) {
        throw new BadRequestException('Cannot reduce stock below currently reserved quantity');
      }

      const newAvailable = newOnHand - inv.quantityReserved;
      const result = await tx.inventory.update({
        where: { id: inv.id },
        data: {
          quantityOnHand: newOnHand,
          quantityAvailable: newAvailable,
          ...(dto.type === 'DAMAGED' && { quantityDamaged: { increment: Math.abs(dto.quantity) } }),
        },
      });

      await tx.stockMovement.create({
        data: {
          inventoryId: inv.id,
          type: dto.type,
          quantity: Math.abs(dto.quantity),
          balanceAfter: newAvailable,
          referenceType: 'MANUAL_ADJUSTMENT',
          reason: dto.reason,
          performedBy: adminUserId,
        },
      });

      return result;
    });

    await this.audit.log({
      adminUserId,
      action: 'STOCK_ADJUSTMENT',
      resource: 'inventory',
      resourceId: variantId,
      newValues: dto as unknown as Record<string, unknown>,
    });

    return updated;
  }

  async getMovements(variantId: string) {
    const inv = await this.prisma.inventory.findUnique({ where: { variantId } });
    if (!inv) throw new NotFoundException('Inventory record not found');

    return this.prisma.stockMovement.findMany({
      where: { inventoryId: inv.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}
