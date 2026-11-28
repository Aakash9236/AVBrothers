import { Injectable } from '@nestjs/common';
import { OfferAppliesTo, OfferType } from '@prisma/client';
import { PrismaService } from '../../core/database/prisma.service';

export interface CartLineForOffer {
  productId: string;
  categoryId: string;
  quantity: number;
  unitPricePaise: number;
}

@Injectable()
export class OffersService {
  constructor(private prisma: PrismaService) {}

  async getActiveOffers() {
    const now = new Date();
    return this.prisma.offer.findMany({
      where: {
        isActive: true,
        OR: [{ startDate: null }, { startDate: { lte: now } }],
        AND: [{ OR: [{ endDate: null }, { endDate: { gte: now } }] }],
      },
      include: {
        products: { select: { productId: true } },
        categories: { select: { categoryId: true } },
        collections: { include: { collection: { include: { products: { select: { productId: true } } } } } },
      },
      orderBy: { priority: 'desc' },
    });
  }

  /**
   * Calculate automatic offer discount on cart lines (server-side).
   */
  async calculateOfferDiscount(lines: CartLineForOffer[], subtotalPaise: number): Promise<number> {
    const offers = await this.getActiveOffers();
    let totalDiscount = 0;

    for (const offer of offers) {
      if (offer.minOrderPaise && subtotalPaise < offer.minOrderPaise) continue;

      const eligibleLines = lines.filter((line) => {
        if (offer.appliesTo === OfferAppliesTo.ALL) return true;
        if (offer.appliesTo === OfferAppliesTo.PRODUCTS) {
          return offer.products.some((p) => p.productId === line.productId);
        }
        if (offer.appliesTo === OfferAppliesTo.CATEGORIES) {
          return offer.categories.some((c) => c.categoryId === line.categoryId);
        }
        if (offer.appliesTo === OfferAppliesTo.COLLECTIONS) {
          return offer.collections.some((oc) =>
            oc.collection.products.some((cp) => cp.productId === line.productId),
          );
        }
        return false;
      });

      if (eligibleLines.length === 0) continue;

      const eligibleSubtotal = eligibleLines.reduce(
        (sum, l) => sum + l.unitPricePaise * l.quantity,
        0,
      );

      let discount = 0;
      if (offer.type === OfferType.PERCENTAGE) {
        discount = Math.round((eligibleSubtotal * offer.value) / 100);
      } else if (offer.type === OfferType.FIXED) {
        discount = Math.min(offer.value, eligibleSubtotal);
      } else if (offer.type === OfferType.BUY_X_GET_Y && offer.buyQuantity && offer.getQuantity) {
        const totalQty = eligibleLines.reduce((sum, l) => sum + l.quantity, 0);
        const groupSize = offer.buyQuantity + offer.getQuantity;
        const freeItems = Math.floor(totalQty / groupSize) * offer.getQuantity;
        if (freeItems > 0) {
          const minPrice = Math.min(...eligibleLines.map((l) => l.unitPricePaise));
          discount = freeItems * minPrice;
        }
      }

      if (offer.maxDiscountPaise) {
        discount = Math.min(discount, offer.maxDiscountPaise);
      }

      if (discount > 0) {
        totalDiscount += discount;
        if (!offer.isStackable) break;
      }
    }

    return Math.min(totalDiscount, subtotalPaise);
  }

  async createOffer(dto: {
    name: string;
    description?: string;
    type: OfferType;
    appliesTo: OfferAppliesTo;
    value: number;
    buyQuantity?: number;
    getQuantity?: number;
    minOrderPaise?: number;
    maxDiscountPaise?: number;
    priority?: number;
    isStackable?: boolean;
    startDate?: string;
    endDate?: string;
    productIds?: string[];
    categoryIds?: string[];
    collectionIds?: string[];
  }) {
    return this.prisma.offer.create({
      data: {
        name: dto.name,
        description: dto.description,
        type: dto.type,
        appliesTo: dto.appliesTo,
        value: dto.value,
        buyQuantity: dto.buyQuantity,
        getQuantity: dto.getQuantity,
        minOrderPaise: dto.minOrderPaise,
        maxDiscountPaise: dto.maxDiscountPaise,
        priority: dto.priority ?? 0,
        isStackable: dto.isStackable ?? false,
        startDate: dto.startDate ? new Date(dto.startDate) : null,
        endDate: dto.endDate ? new Date(dto.endDate) : null,
        products: dto.productIds?.length ? { create: dto.productIds.map((productId) => ({ productId })) } : undefined,
        categories: dto.categoryIds?.length ? { create: dto.categoryIds.map((categoryId) => ({ categoryId })) } : undefined,
        collections: dto.collectionIds?.length ? { create: dto.collectionIds.map((collectionId) => ({ collectionId })) } : undefined,
      },
    });
  }

  listAdmin() {
    return this.prisma.offer.findMany({ orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }] });
  }
}
