import { Injectable, BadRequestException, ConflictException } from '@nestjs/common';
import { ReviewStatus } from '@prisma/client';
import { PrismaService } from '../../core/database/prisma.service';

@Injectable()
export class ReviewsService {
  constructor(private prisma: PrismaService) {}

  getProductReviews(productId: string) {
    return this.prisma.review.findMany({
      where: { productId, status: ReviewStatus.PUBLISHED },
      include: { user: { select: { id: true, name: true, avatarUrl: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async submitReview(
    userId: string,
    productId: string,
    dto: { rating: number; title?: string; body?: string },
  ) {
    if (dto.rating < 1 || dto.rating > 5) throw new BadRequestException('Rating must be 1-5');

    const existing = await this.prisma.review.findUnique({
      where: { productId_userId: { productId, userId } },
    });
    if (existing) throw new ConflictException('You have already reviewed this product');

    const deliveredOrder = await this.prisma.order.findFirst({
      where: {
        userId,
        status: 'DELIVERED',
        items: { some: { productId } },
      },
    });

    if (!deliveredOrder) {
      throw new BadRequestException('Only verified purchasers can review this product');
    }

    return this.prisma.review.create({
      data: {
        productId,
        userId,
        orderId: deliveredOrder.id,
        rating: dto.rating,
        title: dto.title,
        body: dto.body,
        isVerifiedPurchase: true,
        status: ReviewStatus.PENDING,
      },
    });
  }

  listAdmin(status?: ReviewStatus) {
    return this.prisma.review.findMany({
      where: status ? { status } : undefined,
      include: {
        product: { select: { id: true, title: true, slug: true } },
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  moderate(id: string, status: ReviewStatus, adminReply?: string) {
    return this.prisma.review.update({
      where: { id },
      data: { status, adminReply },
    });
  }
}
