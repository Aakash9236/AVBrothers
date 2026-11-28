import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ShipmentStatus, StockMovementType } from '@prisma/client';
import axios from 'axios';
import { PrismaService } from '../../core/database/prisma.service';
import { RedisService } from '../../core/redis/redis.service';

@Injectable()
export class ShippingService {
  private readonly logger = new Logger(ShippingService.name);

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private redis: RedisService,
  ) {}

  async checkPincodeServiceability(pincode: string) {
    const valid = /^[1-9][0-9]{5}$/.test(pincode);
    if (!valid) return { serviceable: false, codAvailable: false, estimatedDays: null };
    return {
      serviceable: true,
      codAvailable: true,
      estimatedDays: '3-5 business days',
      pincode,
    };
  }

  getConfigs() {
    return this.prisma.shippingConfig.findMany({ orderBy: { isDefault: 'desc' } });
  }

  async updateConfig(
    id: string,
    dto: { flatRatePaise?: number; freeShippingThreshold?: number; codExtraChargePaise?: number },
  ) {
    return this.prisma.shippingConfig.update({ where: { id }, data: dto });
  }

  private async getShiprocketToken(): Promise<string | null> {
    const email = this.config.get<string>('app.shiprocket.email');
    const password = this.config.get<string>('app.shiprocket.password');
    if (!email || !password || email.includes('your-')) return null;

    const cached = await this.redis.get('shiprocket:auth_token');
    if (cached) return cached;

    try {
      const res = await axios.post<{ token: string }>(
        'https://apiv2.shiprocket.in/v1/external/auth/login',
        { email, password },
        { timeout: 5000 },
      );
      await this.redis.set('shiprocket:auth_token', res.data.token, 8 * 24 * 3600);
      return res.data.token;
    } catch (err) {
      this.logger.warn(`Shiprocket auth failed: ${err instanceof Error ? err.message : String(err)}`);
      return null;
    }
  }

  async createShipment(
    orderId: string,
    dto: { courierName?: string; awbCode?: string; trackingUrl?: string; estimatedDelivery?: string },
  ) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) throw new NotFoundException('Order not found');

    const token = await this.getShiprocketToken();
    const awb = dto.awbCode ?? (token ? `SR${Date.now()}` : `AWB${Date.now()}`);

    return this.prisma.$transaction(async (tx) => {
      const shipment = await tx.shipment.create({
        data: {
          orderId,
          provider: token ? 'shiprocket' : 'manual',
          courierName: dto.courierName ?? 'Standard Courier',
          awbCode: awb,
          trackingUrl: dto.trackingUrl,
          status: ShipmentStatus.CREATED,
          estimatedDelivery: dto.estimatedDelivery ? new Date(dto.estimatedDelivery) : null,
        },
      });
      await tx.order.update({ where: { id: orderId }, data: { status: 'SHIPPED' } });
      await tx.orderTimeline.create({
        data: { orderId, status: 'SHIPPED', note: `Shipped via ${shipment.courierName} (${shipment.awbCode})` },
      });
      return shipment;
    });
  }

  async handleTrackingWebhook(payload: { awb?: string; current_status?: string }) {
    if (!payload.awb || !payload.current_status) return { received: true };

    const shipment = await this.prisma.shipment.findFirst({
      where: { awbCode: payload.awb },
      include: { order: { include: { items: true } } },
    });
    if (!shipment) return { received: true };

    const upper = payload.current_status.toUpperCase();
    let newShipmentStatus: ShipmentStatus | null = null;
    if (upper.includes('DELIVERED')) newShipmentStatus = ShipmentStatus.DELIVERED;
    else if (upper.includes('OUT FOR DELIVERY')) newShipmentStatus = ShipmentStatus.OUT_FOR_DELIVERY;
    else if (upper.includes('IN TRANSIT')) newShipmentStatus = ShipmentStatus.IN_TRANSIT;
    else if (upper.includes('RTO')) newShipmentStatus = ShipmentStatus.RETURNED;

    if (!newShipmentStatus) return { received: true };

    await this.prisma.$transaction(async (tx) => {
      await tx.shipment.update({
        where: { id: shipment.id },
        data: {
          status: newShipmentStatus!,
          ...(newShipmentStatus === ShipmentStatus.DELIVERED ? { deliveredAt: new Date() } : {}),
        },
      });

      if (newShipmentStatus === ShipmentStatus.DELIVERED) {
        await tx.order.update({
          where: { id: shipment.orderId },
          data: { status: 'DELIVERED', deliveredAt: new Date() },
        });
      } else if (newShipmentStatus === ShipmentStatus.OUT_FOR_DELIVERY) {
        await tx.order.update({ where: { id: shipment.orderId }, data: { status: 'OUT_FOR_DELIVERY' } });
      } else if (newShipmentStatus === ShipmentStatus.RETURNED) {
        await tx.order.update({ where: { id: shipment.orderId }, data: { status: 'CANCELLED', cancelReason: 'RTO' } });
        for (const item of shipment.order.items) {
          const inv = await tx.inventory.findUnique({ where: { variantId: item.variantId } });
          if (inv) {
            const newOnHand = inv.quantityOnHand + item.quantity;
            const newAvailable = newOnHand - inv.quantityReserved;
            await tx.inventory.update({
              where: { id: inv.id },
              data: { quantityOnHand: newOnHand, quantityAvailable: newAvailable },
            });
            await tx.stockMovement.create({
              data: {
                inventoryId: inv.id,
                type: StockMovementType.RETURNED,
                quantity: item.quantity,
                balanceAfter: newAvailable,
                referenceType: 'RTO',
                referenceId: shipment.orderId,
                reason: 'RTO shipment returned to warehouse',
              },
            });
          }
        }
      }
    });

    return { received: true };
  }
}
