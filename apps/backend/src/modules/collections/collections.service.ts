import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { generateSlug } from '../../shared/utils/slug.util';

@Injectable()
export class CollectionsService {
  constructor(private prisma: PrismaService) {}

  findAllPublic() {
    const now = new Date();
    return this.prisma.collection.findMany({
      where: {
        deletedAt: null,
        isVisible: true,
        OR: [{ startDate: null }, { startDate: { lte: now } }],
      },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async findBySlug(slug: string) {
    const collection = await this.prisma.collection.findFirst({
      where: { slug, deletedAt: null, isVisible: true },
      include: {
        products: {
          orderBy: { sortOrder: 'asc' },
          include: {
            product: {
              include: {
                variants: { where: { isActive: true }, take: 1, orderBy: { isDefault: 'desc' } },
              },
            },
          },
        },
      },
    });
    if (!collection) throw new NotFoundException('Collection not found');
    return collection;
  }

  async create(dto: { name: string; slug?: string; description?: string; imageUrl?: string; productIds?: string[] }) {
    const slug = dto.slug ? generateSlug(dto.slug) : generateSlug(dto.name);
    const existing = await this.prisma.collection.findUnique({ where: { slug } });
    if (existing) throw new ConflictException('Collection slug already exists');

    return this.prisma.collection.create({
      data: {
        name: dto.name,
        slug,
        description: dto.description,
        imageUrl: dto.imageUrl,
        products: dto.productIds?.length
          ? { create: dto.productIds.map((productId, idx) => ({ productId, sortOrder: idx })) }
          : undefined,
      },
    });
  }

  listAdmin() {
    return this.prisma.collection.findMany({
      where: { deletedAt: null },
      include: { _count: { select: { products: true } } },
      orderBy: { sortOrder: 'asc' },
    });
  }
}
