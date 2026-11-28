import { Injectable, BadRequestException, ConflictException } from '@nestjs/common';
import { OfferType } from '@prisma/client';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class CouponsService {
  constructor(private prisma: PrismaService) {}

  async validateAndCalculateDiscount(code: string, subtotalPaise: number, userId?: string) {
    const coupon = await this.prisma.coupon.findUnique({ where: { code: code.toUpperCase() } });
    if (!coupon || !coupon.isActive) {
      throw new BadRequestException('Invalid or inactive coupon code');
    }

    const now = new Date();
    if (coupon.startDate && coupon.startDate > now) {
      throw new BadRequestException('Coupon is not yet active');
    }
    if (coupon.endDate && coupon.endDate < now) {
      throw new BadRequestException('Coupon has expired');
    }
    if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
      throw new BadRequestException('Coupon usage limit reached');
    }
    if (coupon.minOrderPaise && subtotalPaise < coupon.minOrderPaise) {
      throw new BadRequestException(`Minimum order value of ₹${coupon.minOrderPaise / 100} required`);
    }

    if (userId) {
      if (coupon.perUserLimit) {
        const userUsages = await this.prisma.couponUsage.count({
          where: { couponId: coupon.id, userId },
        });
        if (userUsages >= coupon.perUserLimit) {
          throw new BadRequestException('You have already reached the usage limit for this coupon');
        }
      }
      if (coupon.isFirstOrderOnly) {
        const priorOrders = await this.prisma.order.count({
          where: { userId, status: { notIn: ['PAYMENT_FAILED', 'CANCELLED'] } },
        });
        if (priorOrders > 0) {
          throw new BadRequestException('This coupon is valid for first-time orders only');
        }
      }
    }

    let discountPaise = 0;
    if (coupon.type === OfferType.PERCENTAGE) {
      discountPaise = Math.round((subtotalPaise * coupon.value) / 100);
    } else if (coupon.type === OfferType.FIXED) {
      discountPaise = Math.min(coupon.value, subtotalPaise);
    }

    if (coupon.maxDiscountPaise) {
      discountPaise = Math.min(discountPaise, coupon.maxDiscountPaise);
    }

    return { coupon, discountPaise };
  }

  async create(dto: {
    code: string;
    description?: string;
    type: OfferType;
    value: number;
    minOrderPaise?: number;
    maxDiscountPaise?: number;
    usageLimit?: number;
    perUserLimit?: number;
    isFirstOrderOnly?: boolean;
    startDate?: string;
    endDate?: string;
  }) {
    const code = dto.code.toUpperCase();
    const existing = await this.prisma.coupon.findUnique({ where: { code } });
    if (existing) throw new ConflictException(`Coupon "${code}" already exists`);

    return this.prisma.coupon.create({
      data: {
        code,
        description: dto.description,
        type: dto.type,
        value: dto.value,
        minOrderPaise: dto.minOrderPaise,
        maxDiscountPaise: dto.maxDiscountPaise,
        usageLimit: dto.usageLimit,
        perUserLimit: dto.perUserLimit,
        isFirstOrderOnly: dto.isFirstOrderOnly ?? false,
        startDate: dto.startDate ? new Date(dto.startDate) : null,
        endDate: dto.endDate ? new Date(dto.endDate) : null,
      },
    });
  }

  listAdmin() {
    return this.prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
  }
}
