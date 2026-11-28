import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { RedisService } from '../../core/redis/redis.service';
import { AuditService } from '../audit/audit.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { generateSlug } from '../../shared/utils/slug.util';
import { CACHE_KEYS, CACHE_TTL } from '../../shared/constants/cache-keys';

@Injectable()
export class CategoriesService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private audit: AuditService,
  ) {}

  async getPublicTree() {
    return this.redis.cacheOrFetch(
      CACHE_KEYS.CATEGORY_TREE,
      async () => {
        const categories = await this.prisma.category.findMany({
          where: { deletedAt: null, isVisible: true },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          include: { _count: { select: { products: { where: { status: 'ACTIVE', deletedAt: null } } } } },
        });
        return this.buildTree(categories);
      },
      CACHE_TTL.CATEGORY_TREE,
    );
  }

  async getAdminList() {
    const categories = await this.prisma.category.findMany({
      where: { deletedAt: null },
      orderBy: [{ level: 'asc' }, { sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        parent: { select: { id: true, name: true } },
        _count: { select: { products: { where: { deletedAt: null } } } },
      },
    });
    return categories;
  }

  async findBySlug(slug: string) {
    const category = await this.prisma.category.findFirst({
      where: { slug, deletedAt: null, isVisible: true },
      include: {
        children: { where: { deletedAt: null, isVisible: true }, orderBy: { sortOrder: 'asc' } },
        attributeTemplates: { include: { attribute: { include: { values: { orderBy: { sortOrder: 'asc' } } } } } },
      },
    });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async create(dto: CreateCategoryDto, adminUserId?: string) {
    const slug = dto.slug ? generateSlug(dto.slug) : generateSlug(dto.name);
    const existing = await this.prisma.category.findUnique({ where: { slug } });
    if (existing) throw new ConflictException(`Category slug "${slug}" already exists`);

    let level = 0;
    if (dto.parentId) {
      const parent = await this.prisma.category.findFirst({ where: { id: dto.parentId, deletedAt: null } });
      if (!parent) throw new NotFoundException('Parent category not found');
      if (parent.level >= 2) throw new BadRequestException('Maximum category nesting depth (3 levels) reached');
      level = parent.level + 1;
    }

    const category = await this.prisma.category.create({
      data: {
        parentId: dto.parentId ?? null,
        name: dto.name,
        slug,
        description: dto.description,
        imageUrl: dto.imageUrl,
        bannerUrl: dto.bannerUrl,
        metaTitle: dto.metaTitle,
        metaDescription: dto.metaDescription,
        sortOrder: dto.sortOrder ?? 0,
        isVisible: dto.isVisible ?? true,
        level,
      },
    });

    await this.invalidateCache();
    await this.audit.log({
      adminUserId,
      action: 'CREATE',
      resource: 'categories',
      resourceId: category.id,
      newValues: { name: category.name, slug: category.slug },
    });

    return category;
  }

  async update(id: string, dto: UpdateCategoryDto, adminUserId?: string) {
    const existing = await this.prisma.category.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new NotFoundException('Category not found');

    let level = existing.level;
    if (dto.parentId !== undefined && dto.parentId !== existing.parentId) {
      if (dto.parentId === id) throw new BadRequestException('Category cannot be its own parent');
      if (dto.parentId === null) {
        level = 0;
      } else {
        const parent = await this.prisma.category.findFirst({ where: { id: dto.parentId, deletedAt: null } });
        if (!parent) throw new NotFoundException('Parent category not found');
        if (parent.level >= 2) throw new BadRequestException('Maximum category nesting depth reached');
        level = parent.level + 1;
      }
    }

    const updated = await this.prisma.category.update({
      where: { id },
      data: {
        ...dto,
        slug: dto.slug ? generateSlug(dto.slug) : undefined,
        level,
      },
    });

    await this.invalidateCache();
    await this.audit.log({
      adminUserId,
      action: 'UPDATE',
      resource: 'categories',
      resourceId: id,
      oldValues: { name: existing.name, isVisible: existing.isVisible },
      newValues: dto as unknown as Record<string, unknown>,
    });

    return updated;
  }

  async remove(id: string, adminUserId?: string) {
    const existing = await this.prisma.category.findFirst({
      where: { id, deletedAt: null },
      include: { _count: { select: { products: { where: { deletedAt: null } }, children: { where: { deletedAt: null } } } } },
    });
    if (!existing) throw new NotFoundException('Category not found');
    if (existing._count.products > 0) {
      throw new BadRequestException('Cannot delete category with active products');
    }
    if (existing._count.children > 0) {
      throw new BadRequestException('Cannot delete category with subcategories');
    }

    await this.prisma.category.update({
      where: { id },
      data: { deletedAt: new Date(), isVisible: false },
    });

    await this.invalidateCache();
    await this.audit.log({
      adminUserId,
      action: 'DELETE',
      resource: 'categories',
      resourceId: id,
      oldValues: { name: existing.name },
    });

    return { deleted: true };
  }

  private buildTree<T extends { id: string; parentId: string | null }>(items: T[]): (T & { children: T[] })[] {
    const map = new Map<string, T & { children: T[] }>();
    const roots: (T & { children: T[] })[] = [];
    for (const item of items) {
      map.set(item.id, { ...item, children: [] });
    }
    for (const item of items) {
      const node = map.get(item.id)!;
      if (item.parentId && map.has(item.parentId)) {
        map.get(item.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    }
    return roots;
  }

  private async invalidateCache() {
    await this.redis.del(CACHE_KEYS.CATEGORY_TREE);
    await this.redis.delPattern('categories:*');
  }
}
