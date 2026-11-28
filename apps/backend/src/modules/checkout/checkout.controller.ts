import { Body, Controller, Headers, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { PaymentMethod } from '@prisma/client';
import { CheckoutService } from './checkout.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { CurrentUser, JwtPayload } from '../../core/decorators/current-user.decorator';
import { PlaceCodDto, PlaceOrderDto } from './dto/checkout.dto';

@ApiTags('Checkout')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('checkout')
export class CheckoutController {
  constructor(private checkout: CheckoutService) {}

  @Post('validate')
  validate(@CurrentUser() user: JwtPayload) {
    return this.checkout.validateCheckout(user.id);
  }

  @Post('place-order')
  @ApiHeader({ name: 'idempotency-key', required: false, description: 'Unique UUID to prevent duplicate orders on retry' })
  placeOrder(
    @CurrentUser() user: JwtPayload,
    @Body() body: PlaceOrderDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.checkout.placeOrder(user.id, body, idempotencyKey);
  }

  @Post('cod')
  @ApiHeader({ name: 'idempotency-key', required: false })
  placeCod(
    @CurrentUser() user: JwtPayload,
    @Body() body: PlaceCodDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.checkout.placeOrder(user.id, { ...body, paymentMethod: PaymentMethod.COD }, idempotencyKey);
  }
}
