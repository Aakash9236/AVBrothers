import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PricingService } from './pricing.service';
import { BillingConfig, BillingSettingsService, StoreProfileConfig } from './billing-settings.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../../core/decorators/current-user.decorator';
import { Public } from '../../core/decorators/public.decorator';

@ApiTags('Pricing & Billing')
@Controller('pricing')
export class PublicPricingController {
  constructor(private billingSettings: BillingSettingsService) {}

  @Public()
  @Get('billing-config')
  async getPublicBillingConfig() {
    const cfg = await this.billingSettings.getBillingConfig();
    return {
      platformFeePaise: cfg.platformFeePaise,
      platformFeeWaiverThresholdPaise: cfg.platformFeeWaiverThresholdPaise,
      codFeePaise: cfg.codFeePaise,
      freeShippingThresholdPaise: cfg.freeShippingThresholdPaise,
      flatShippingRatePaise: cfg.flatShippingRatePaise,
      codEnabled: cfg.codEnabled,
      maxCodOrderValuePaise: cfg.maxCodOrderValuePaise,
      showMrpSavings: cfg.showMrpSavings,
    };
  }

  @Public()
  @Get('store-profile')
  getPublicStoreProfile() {
    return this.billingSettings.getStoreProfile();
  }
}

@ApiTags('Admin - Pricing & Billing')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'PRODUCT_MANAGER', 'MARKETING_MANAGER')
@Controller('admin/pricing')
export class AdminPricingController {
  constructor(
    private pricing: PricingService,
    private billingSettings: BillingSettingsService,
  ) {}

  @Get('rules')
  list(@Query('variantId') variantId?: string) {
    return this.pricing.listRules(variantId);
  }

  @Post('rules/:variantId')
  create(
    @CurrentUser() user: JwtPayload,
    @Param('variantId') variantId: string,
    @Body() body: { sellingPricePaise: number; compareAtPricePaise?: number; startDate: string; endDate?: string },
  ) {
    return this.pricing.createPriceRule(variantId, body, user.id);
  }

  @Get('billing-config')
  getBillingConfig() {
    return this.billingSettings.getBillingConfig();
  }

  @Put('billing-config')
  updateBillingConfig(@Body() body: Partial<BillingConfig>) {
    return this.billingSettings.updateBillingConfig(body);
  }

  @Get('store-profile')
  getStoreProfile() {
    return this.billingSettings.getStoreProfile();
  }

  @Put('store-profile')
  updateStoreProfile(@Body() body: Partial<StoreProfileConfig>) {
    return this.billingSettings.updateStoreProfile(body);
  }
}
