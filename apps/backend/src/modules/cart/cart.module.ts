import { Module } from '@nestjs/common';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { OffersModule } from '../offers/offers.module';
import { CouponsModule } from '../coupons/coupons.module';
import { PricingModule } from '../pricing/pricing.module';

@Module({
  imports: [OffersModule, CouponsModule, PricingModule],
  controllers: [CartController],
  providers: [CartService],
  exports: [CartService],
})
export class CartModule {}
