import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class PricingService {
  constructor(private prisma: PrismaService) {}

  /**
   * Resolve effective selling price for a variant considering active scheduled PriceRules.
   */
  async getEffectivePricePaise(variantId: string): Promise<{
    mrpPaise: number;
    sellingPricePaise: number;
  }> {
    const variant = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
      select: { mrpPaise: true, sellingPricePaise: true },
    });
    if (!variant) throw new NotFoundException('Variant not found');

    const now = new Date();
    const activeRule = await this.prisma.priceRule.findFirst({
      where: {
        variantId,
        isActive: true,
        startDate: { lte: now },
        OR: [{ endDate: null }, { endDate: { gte: now } }],
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      mrpPaise: variant.mrpPaise,
      sellingPricePaise: activeRule ? activeRule.sellingPricePaise : variant.sellingPricePaise,
    };
  }

  async createPriceRule(
    variantId: string,
    dto: { sellingPricePaise: number; compareAtPricePaise?: number; startDate: string; endDate?: string },
    adminUserId: string,
  ) {
    const variant = await this.prisma.productVariant.findUnique({ where: { id: variantId } });
    if (!variant) throw new NotFoundException('Variant not found');
    if (dto.sellingPricePaise > variant.mrpPaise) {
      throw new BadRequestException('Scheduled selling price cannot exceed MRP');
    }

    return this.prisma.priceRule.create({
      data: {
        variantId,
        sellingPricePaise: dto.sellingPricePaise,
        compareAtPricePaise: dto.compareAtPricePaise,
        startDate: new Date(dto.startDate),
        endDate: dto.endDate ? new Date(dto.endDate) : null,
        createdBy: adminUserId,
      },
    });
  }

  listRules(variantId?: string) {
    return this.prisma.priceRule.findMany({
      where: variantId ? { variantId } : undefined,
      include: { variant: { select: { id: true, sku: true, title: true } } },
      orderBy: { startDate: 'desc' },
    });
  }
}
