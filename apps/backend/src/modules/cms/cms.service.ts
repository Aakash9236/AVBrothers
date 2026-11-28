import { Injectable, NotFoundException } from '@nestjs/common';
import { HomepageSectionType, Prisma } from '@prisma/client';
import { PrismaService } from '../../core/database/prisma.service';
import { RedisService } from '../../core/redis/redis.service';
import { CACHE_KEYS, CACHE_TTL } from '../../shared/constants/cache-keys';

@Injectable()
export class CmsService {
  constructor(private prisma: PrismaService, private redis: RedisService) {}

  async getHomepage() {
    return this.redis.cacheOrFetch(
      CACHE_KEYS.CMS_HOMEPAGE,
      async () => {
        const now = new Date();
        return this.prisma.homepageSection.findMany({
          where: {
            isVisible: true,
            OR: [{ startDate: null }, { startDate: { lte: now } }],
            AND: [{ OR: [{ endDate: null }, { endDate: { gte: now } }] }],
          },
          orderBy: { sortOrder: 'asc' },
          include: {
            products: {
              orderBy: { sortOrder: 'asc' },
              include: {
                product: {
                  include: { variants: { where: { isActive: true }, take: 1, orderBy: { isDefault: 'desc' } } },
                },
              },
            },
            categories: { orderBy: { sortOrder: 'asc' }, include: { category: true } },
          },
        });
      },
      CACHE_TTL.CMS_HOMEPAGE,
    );
  }

  listAdmin() {
    return this.prisma.homepageSection.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { products: true, categories: true } } },
    });
  }

  async createSection(dto: {
    type: HomepageSectionType;
    title?: string;
    subtitle?: string;
    ctaText?: string;
    ctaLink?: string;
    imageUrl?: string;
    mobileImageUrl?: string;
    sortOrder?: number;
    isVisible?: boolean;
    customHtml?: string;
    config?: Record<string, unknown>;
    productIds?: string[];
    categoryIds?: string[];
  }) {
    const created = await this.prisma.homepageSection.create({
      data: {
        type: dto.type,
        title: dto.title,
        subtitle: dto.subtitle,
        ctaText: dto.ctaText,
        ctaLink: dto.ctaLink,
        imageUrl: dto.imageUrl,
        mobileImageUrl: dto.mobileImageUrl,
        sortOrder: dto.sortOrder ?? 0,
        isVisible: dto.isVisible ?? true,
        customHtml: dto.customHtml,
        config: (dto.config ?? {}) as Prisma.InputJsonValue,
        products: dto.productIds?.length
          ? { create: dto.productIds.map((productId, idx) => ({ productId, sortOrder: idx })) }
          : undefined,
        categories: dto.categoryIds?.length
          ? { create: dto.categoryIds.map((categoryId, idx) => ({ categoryId, sortOrder: idx })) }
          : undefined,
      },
    });
    await this.redis.del(CACHE_KEYS.CMS_HOMEPAGE);
    return created;
  }

  async updateSection(id: string, dto: Partial<Parameters<CmsService['createSection']>[0]>) {
    const existing = await this.prisma.homepageSection.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Section not found');

    const updated = await this.prisma.homepageSection.update({
      where: { id },
      data: {
        type: dto.type,
        title: dto.title,
        subtitle: dto.subtitle,
        ctaText: dto.ctaText,
        ctaLink: dto.ctaLink,
        imageUrl: dto.imageUrl,
        mobileImageUrl: dto.mobileImageUrl,
        sortOrder: dto.sortOrder,
        isVisible: dto.isVisible,
        customHtml: dto.customHtml,
        config: dto.config as Prisma.InputJsonValue | undefined,
      },
    });
    await this.redis.del(CACHE_KEYS.CMS_HOMEPAGE);
    return updated;
  }

  async reorder(orderedIds: string[]) {
    await this.prisma.$transaction(
      orderedIds.map((id, idx) =>
        this.prisma.homepageSection.update({ where: { id }, data: { sortOrder: idx } }),
      ),
    );
    await this.redis.del(CACHE_KEYS.CMS_HOMEPAGE);
    return { reordered: true };
  }

  async remove(id: string) {
    await this.prisma.homepageSection.delete({ where: { id } });
    await this.redis.del(CACHE_KEYS.CMS_HOMEPAGE);
    return { deleted: true };
  }
}
