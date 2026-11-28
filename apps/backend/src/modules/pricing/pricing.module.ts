import { Module } from '@nestjs/common';
import { PricingService } from './pricing.service';
import { GstTaxService } from './gst-tax.service';
import { BillingSettingsService } from './billing-settings.service';
import { AdminPricingController, PublicPricingController } from './pricing.controller';

@Module({
  controllers: [AdminPricingController, PublicPricingController],
  providers: [PricingService, GstTaxService, BillingSettingsService],
  exports: [PricingService, GstTaxService, BillingSettingsService],
})
export class PricingModule {}
