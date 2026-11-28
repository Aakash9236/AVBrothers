import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { Prisma, ProductStatus } from '@prisma/client';
import { PrismaService } from '../../core/database/prisma.service';
import { RedisService } from '../../core/redis/redis.service';
import { AuditService } from '../audit/audit.service';
import { CreateProductDto, UpdateProductDto, ProductQueryDto } from './dto/product.dto';
import { generateSlug } from '../../shared/utils/slug.util';
import { CACHE_KEYS, CACHE_TTL } from '../../shared/constants/cache-keys';
import { createPaginatedResponse } from '../../shared/dto/pagination.dto';

@Injectable()
export class ProductsService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private audit: AuditService,
  ) {}

  async listPublic(query: ProductQueryDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      status: ProductStatus.ACTIVE,
      deletedAt: null,
    };

    if (query.category) {
      where.category = {
        OR: [{ slug: query.category }, { parent: { slug: query.category } }],
      };
    }

    if (query.collection) {
      where.collectionProducts = { some: { collection: { slug: query.collection } } };
    }

    if (query.q) {
      where.OR = [
        { title: { contains: query.q, mode: 'insensitive' } },
        { shortDescription: { contains: query.q, mode: 'insensitive' } },
        { tags: { has: query.q.toLowerCase() } },
      ];
    }

    if (query.featured) where.isFeatured = true;
    if (query.newArrival) where.isNewArrival = true;
    if (query.bestSeller) where.isBestSeller = true;

    const variantFilter: Prisma.ProductVariantWhereInput = { isActive: true };
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      variantFilter.sellingPricePaise = {
        ...(query.minPrice !== undefined && { gte: query.minPrice }),
        ...(query.maxPrice !== undefined && { lte: query.maxPrice }),
      };
    }
    if (query.inStock) {
      variantFilter.inventory = { quantityAvailable: { gt: 0 } };
    }
    if (query.size || query.color) {
      const attrConditions: Prisma.VariantAttributeWhereInput[] = [];
      if (query.size) {
        attrConditions.push({
          attribute: { slug: 'size' },
          attributeValue: { value: { equals: query.size, mode: 'insensitive' } },
        });
      }
      if (query.color) {
        attrConditions.push({
          attribute: { slug: 'color' },
          attributeValue: { value: { equals: query.color, mode: 'insensitive' } },
        });
      }
      variantFilter.AND = attrConditions.map((c) => ({ attributes: { some: c } }));
    }

    if (Object.keys(variantFilter).length > 1) {
      where.variants = { some: variantFilter };
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' };
    if (query.sort === 'popular') orderBy = { viewCount: 'desc' };
    else if (query.sort === 'newest') orderBy = { createdAt: 'desc' };

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip: query.sort === 'price_asc' || query.sort === 'price_desc' ? undefined : skip,
        take: query.sort === 'price_asc' || query.sort === 'price_desc' ? undefined : limit,
        orderBy,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          variants: {
            where: { isActive: true },
            orderBy: [{ isDefault: 'desc' }, { sellingPricePaise: 'asc' }],
            take: 1,
            include: {
              inventory: { select: { quantityAvailable: true } },
            },
          },
          _count: { select: { reviews: { where: { status: 'PUBLISHED' } } } },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    let resultItems = items;
    if (query.sort === 'price_asc' || query.sort === 'price_desc') {
      const dir = query.sort === 'price_asc' ? 1 : -1;
      resultItems = [...items]
        .sort((a, b) => {
          const pa = a.variants[0]?.sellingPricePaise ?? 0;
          const pb = b.variants[0]?.sellingPricePaise ?? 0;
          return (pa - pb) * dir;
        })
        .slice(skip, skip + limit);
    }

    return createPaginatedResponse(resultItems, total, page, limit);
  }

  async findBySlug(slug: string) {
    return this.redis.cacheOrFetch(
      CACHE_KEYS.PRODUCT(slug),
      async () => {
        const product = await this.prisma.product.findFirst({
          where: { slug, status: ProductStatus.ACTIVE, deletedAt: null },
          include: {
            category: { select: { id: true, name: true, slug: true, parent: { select: { id: true, name: true, slug: true } } } },
            images: { orderBy: { sortOrder: 'asc' } },
            attributes: { include: { attribute: true, attributeValue: true } },
            variants: {
              where: { isActive: true },
              orderBy: [{ isDefault: 'desc' }, { sellingPricePaise: 'asc' }],
              include: {
                inventory: { select: { quantityAvailable: true } },
                attributes: { include: { attribute: true, attributeValue: true } },
                images: { orderBy: { sortOrder: 'asc' } },
              },
            },
            reviews: {
              where: { status: 'PUBLISHED' },
              orderBy: { createdAt: 'desc' },
              take: 10,
              include: { user: { select: { id: true, name: true, avatarUrl: true } } },
            },
          },
        });
        if (!product) throw new NotFoundException('Product not found');
        return product;
      },
      CACHE_TTL.PRODUCT_DETAIL,
    );
  }

  async findRelated(slug: string) {
    const product = await this.prisma.product.findFirst({
      where: { slug, deletedAt: null },
      select: { id: true, categoryId: true },
    });
    if (!product) throw new NotFoundException('Product not found');

    return this.prisma.product.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: product.id },
        status: ProductStatus.ACTIVE,
        deletedAt: null,
      },
      take: 4,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: { where: { isActive: true }, take: 1, orderBy: { isDefault: 'desc' } },
      },
    });
  }

  // ─── Admin Methods ─────────────────────────────────────────
  async listAdmin(page = 1, limit = 20, status?: ProductStatus, q?: string) {
    const where: Prisma.ProductWhereInput = { deletedAt: null };
    if (status) where.status = status;
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { variants: { some: { sku: { contains: q, mode: 'insensitive' } } } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          category: { select: { id: true, name: true } },
          variants: {
            include: { inventory: { select: { quantityAvailable: true, quantityOnHand: true } } },
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return createPaginatedResponse(items, total, page, limit);
  }

  async findByIdAdmin(id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
        attributes: { include: { attribute: true, attributeValue: true } },
        variants: {
          include: {
            inventory: true,
            attributes: { include: { attribute: true, attributeValue: true } },
          },
        },
      },
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async create(dto: CreateProductDto, adminUserId?: string) {
    const slug = dto.slug ? generateSlug(dto.slug) : generateSlug(dto.title);
    const existing = await this.prisma.product.findUnique({ where: { slug } });
    if (existing) throw new ConflictException(`Product slug "${slug}" already exists`);

    const product = await this.prisma.product.create({
      data: {
        categoryId: dto.categoryId,
        title: dto.title,
        slug,
        description: dto.description,
        shortDescription: dto.shortDescription,
        coverImageUrl: dto.coverImageUrl,
        status: dto.status ?? ProductStatus.DRAFT,
        isFeatured: dto.isFeatured ?? false,
        isNewArrival: dto.isNewArrival ?? false,
        isBestSeller: dto.isBestSeller ?? false,
        tags: dto.tags ?? [],
        metaTitle: dto.metaTitle,
        metaDescription: dto.metaDescription,
        sortOrder: dto.sortOrder ?? 0,
      },
      include: { category: true },
    });

    await this.audit.log({
      adminUserId,
      action: 'CREATE',
      resource: 'products',
      resourceId: product.id,
      newValues: { title: product.title, slug: product.slug },
    });

    return product;
  }

  async update(id: string, dto: UpdateProductDto, adminUserId?: string) {
    const existing = await this.prisma.product.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new NotFoundException('Product not found');

    const updated = await this.prisma.product.update({
      where: { id },
      data: {
        ...dto,
        slug: dto.slug ? generateSlug(dto.slug) : undefined,
      },
    });

    await this.redis.del(CACHE_KEYS.PRODUCT(existing.slug));
    if (updated.slug !== existing.slug) {
      await this.redis.del(CACHE_KEYS.PRODUCT(updated.slug));
    }

    await this.audit.log({
      adminUserId,
      action: 'UPDATE',
      resource: 'products',
      resourceId: id,
      oldValues: { title: existing.title, status: existing.status },
      newValues: dto as unknown as Record<string, unknown>,
    });

    return updated;
  }

  async remove(id: string, adminUserId?: string) {
    const existing = await this.prisma.product.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new NotFoundException('Product not found');

    await this.prisma.product.update({
      where: { id },
      data: { deletedAt: new Date(), status: ProductStatus.ARCHIVED },
    });

    await this.redis.del(CACHE_KEYS.PRODUCT(existing.slug));
    await this.audit.log({
      adminUserId,
      action: 'DELETE',
      resource: 'products',
      resourceId: id,
      oldValues: { title: existing.title },
    });

    return { deleted: true };
  }

  async addImage(productId: string, url: string, altText?: string, isCover = false) {
    const product = await this.prisma.product.findFirst({ where: { id: productId, deletedAt: null } });
    if (!product) throw new NotFoundException('Product not found');

    const image = await this.prisma.$transaction(async (tx) => {
      if (isCover) {
        await tx.productImage.updateMany({ where: { productId }, data: { isCover: false } });
        await tx.product.update({ where: { id: productId }, data: { coverImageUrl: url } });
      }
      return tx.productImage.create({
        data: { productId, url, altText, isCover },
      });
    });

    await this.redis.del(CACHE_KEYS.PRODUCT(product.slug));
    return image;
  }

  async removeImage(productId: string, imageId: string) {
    await this.prisma.productImage.deleteMany({ where: { id: imageId, productId } });
    return { deleted: true };
  }
}
