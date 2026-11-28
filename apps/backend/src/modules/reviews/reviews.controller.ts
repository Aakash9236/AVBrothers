import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ReviewStatus } from '@prisma/client';
import { ReviewsService } from './reviews.service';
import { Public } from '../../core/decorators/public.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../../core/decorators/current-user.decorator';

@ApiTags('Reviews')
@Controller('products/:productId/reviews')
export class ReviewsController {
  constructor(private reviews: ReviewsService) {}

  @Get()
  @Public()
  list(@Param('productId') productId: string) {
    return this.reviews.getProductReviews(productId);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  submit(
    @CurrentUser() user: JwtPayload,
    @Param('productId') productId: string,
    @Body() body: { rating: number; title?: string; body?: string },
  ) {
    return this.reviews.submitReview(user.id, productId, body);
  }
}

@ApiTags('Admin - Reviews')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'CUSTOMER_SUPPORT', 'PRODUCT_MANAGER')
@Controller('admin/reviews')
export class AdminReviewsController {
  constructor(private reviews: ReviewsService) {}

  @Get()
  list(@Query('status') status?: ReviewStatus) {
    return this.reviews.listAdmin(status);
  }

  @Patch(':id')
  moderate(
    @Param('id') id: string,
    @Body() body: { status: ReviewStatus; adminReply?: string },
  ) {
    return this.reviews.moderate(id, body.status, body.adminReply);
  }
}
