import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CartService } from './cart.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../core/guards/optional-jwt-auth.guard';
import { CurrentUser, JwtPayload } from '../../core/decorators/current-user.decorator';
import { AddToCartDto, ApplyCouponDto, MergeCartDto, UpdateCartItemDto } from './dto/cart.dto';

@ApiTags('Cart')
@Controller('cart')
export class CartController {
  constructor(private cart: CartService) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  getCart(
    @CurrentUser() user?: JwtPayload,
    @Headers('x-guest-session') guestSessionId?: string,
  ) {
    return this.cart.getOrCreateCart(user?.id, guestSessionId);
  }

  @Post('items')
  @UseGuards(OptionalJwtAuthGuard)
  addItem(
    @Body() body: AddToCartDto,
    @CurrentUser() user?: JwtPayload,
    @Headers('x-guest-session') guestSessionId?: string,
  ) {
    return this.cart.addItem(body.variantId, body.quantity, user?.id, guestSessionId);
  }

  @Patch('items/:id')
  @UseGuards(OptionalJwtAuthGuard)
  updateItem(
    @Param('id') id: string,
    @Body() body: UpdateCartItemDto,
    @CurrentUser() user?: JwtPayload,
    @Headers('x-guest-session') guestSessionId?: string,
  ) {
    return this.cart.updateItemQuantity(id, body.quantity, user?.id, guestSessionId);
  }

  @Delete('items/:id')
  @UseGuards(OptionalJwtAuthGuard)
  removeItem(
    @Param('id') id: string,
    @CurrentUser() user?: JwtPayload,
    @Headers('x-guest-session') guestSessionId?: string,
  ) {
    return this.cart.removeItem(id, user?.id, guestSessionId);
  }

  @Delete()
  @UseGuards(OptionalJwtAuthGuard)
  clearCart(
    @CurrentUser() user?: JwtPayload,
    @Headers('x-guest-session') guestSessionId?: string,
  ) {
    return this.cart.clearCart(user?.id, guestSessionId);
  }

  @Post('merge')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  merge(@CurrentUser() user: JwtPayload, @Body() body: MergeCartDto) {
    return this.cart.mergeGuestCart(user.id, body.guestSessionId);
  }

  @Post('coupon')
  @UseGuards(OptionalJwtAuthGuard)
  applyCoupon(
    @Body() body: ApplyCouponDto,
    @CurrentUser() user?: JwtPayload,
    @Headers('x-guest-session') guestSessionId?: string,
  ) {
    return this.cart.applyCoupon(body.couponCode, user?.id, guestSessionId);
  }

  @Delete('coupon')
  @UseGuards(OptionalJwtAuthGuard)
  removeCoupon(
    @CurrentUser() user?: JwtPayload,
    @Headers('x-guest-session') guestSessionId?: string,
  ) {
    return this.cart.removeCoupon(user?.id, guestSessionId);
  }
}
