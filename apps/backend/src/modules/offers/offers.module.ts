import { Module } from '@nestjs/common';
import { OffersController, AdminOffersController } from './offers.controller';
import { OffersService } from './offers.service';

@Module({
  controllers: [OffersController, AdminOffersController],
  providers: [OffersService],
  exports: [OffersService],
})
export class OffersModule {}
