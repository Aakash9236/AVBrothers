import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { ProductsService } from '../products/products.service';
import { ProductQueryDto } from '../products/dto/product.dto';

@Injectable()
export class SearchService {
  constructor(private prisma: PrismaService, private products: ProductsService) {}

  search(query: ProductQueryDto) {
    return this.products.listPublic(query);
  }

  async suggestions(q: string) {
    const trimmed = q.trim();
    if (trimmed.length < 2) return [];

    try {
      const ftsMatches = await this.prisma.$queryRaw<
        { id: string; title: string; slug: string; cover_image_url: string | null }[]
      >`
        SELECT id, title, slug, cover_image_url
        FROM products
        WHERE status = 'ACTIVE'
          AND deleted_at IS NULL
          AND to_tsvector('english', title || ' ' || COALESCE(description, '')) @@ websearch_to_tsquery('english', ${trimmed})
        ORDER BY ts_rank(to_tsvector('english', title || ' ' || COALESCE(description, '')), websearch_to_tsquery('english', ${trimmed})) DESC
        LIMIT 8
      `;
      if (ftsMatches.length > 0) {
        return ftsMatches.map((m) => ({
          id: m.id,
          title: m.title,
          slug: m.slug,
          coverImageUrl: m.cover_image_url,
        }));
      }
    } catch {
      // Fallback to ILIKE if query syntax is partial
    }

    return this.prisma.product.findMany({
      where: {
        status: 'ACTIVE',
        deletedAt: null,
        OR: [
          { title: { contains: trimmed, mode: 'insensitive' } },
          { tags: { has: trimmed.toLowerCase() } },
        ],
      },
      select: { id: true, title: true, slug: true, coverImageUrl: true },
      take: 8,
    });
  }
}
