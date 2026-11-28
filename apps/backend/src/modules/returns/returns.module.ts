import { Module } from '@nestjs/common';
import { ReturnsController, AdminReturnsController } from './returns.controller';
import { ReturnsService } from './returns.service';
import { PaymentsModule } from '../payments/payments.module';

@Module({
  imports: [PaymentsModule],
  controllers: [ReturnsController, AdminReturnsController],
  providers: [ReturnsService],
  exports: [ReturnsService],
})
export class ReturnsModule {}
