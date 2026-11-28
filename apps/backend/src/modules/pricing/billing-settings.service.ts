import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../core/database/prisma.service';

export interface MarketplaceChannelConfig {
  code: 'DIRECT' | 'FLIPKART' | 'MEESHO' | 'AMAZON';
  name: string;
  enabled: boolean;
  commissionPercent: number;
  packagingFeePaise: number;
  skuPrefix: string;
}

export interface BillingConfig {
  platformFeePaise: number;
  platformFeeWaiverThresholdPaise: number;
  codFeePaise: number;
  freeShippingThresholdPaise: number;
  flatShippingRatePaise: number;
  codEnabled: boolean;
  maxCodOrderValuePaise: number;
  lowValueGstPercent: number;
  highValueGstPercent: number;
  gstThresholdPaise: number;
  showMrpSavings: boolean;
  channels: MarketplaceChannelConfig[];
}

export const DEFAULT_BILLING_CONFIG: BillingConfig = {
  platformFeePaise: 1900, // ₹19 Flipkart/Meesho-style platform fee
  platformFeeWaiverThresholdPaise: 199900, // Waived above ₹1,999
  codFeePaise: 4900, // ₹49 COD handling fee
  freeShippingThresholdPaise: 99900, // ₹999
  flatShippingRatePaise: 9900, // ₹99
  codEnabled: true,
  maxCodOrderValuePaise: 500000, // ₹5,000
  lowValueGstPercent: 5,
  highValueGstPercent: 12,
  gstThresholdPaise: 100000, // ₹1,000
  showMrpSavings: true,
  channels: [
    {
      code: 'DIRECT',
      name: 'AV Brothers Storefront',
      enabled: true,
      commissionPercent: 0,
      packagingFeePaise: 0,
      skuPrefix: 'AVB',
    },
    {
      code: 'FLIPKART',
      name: 'Flipkart Seller Hub',
      enabled: true,
      commissionPercent: 14,
      packagingFeePaise: 2500,
      skuPrefix: 'FK-AVB',
    },
    {
      code: 'MEESHO',
      name: 'Meesho Supplier Panel',
      enabled: true,
      commissionPercent: 0,
      packagingFeePaise: 1500,
      skuPrefix: 'MS-AVB',
    },
    {
      code: 'AMAZON',
      name: 'Amazon India (ASIN)',
      enabled: false,
      commissionPercent: 16,
      packagingFeePaise: 3000,
      skuPrefix: 'AMZ-AVB',
    },
  ],
};

const BILLING_SETTINGS_KEY = 'billing_config';

@Injectable()
export class BillingSettingsService {
  constructor(private prisma: PrismaService) {}

  async getBillingConfig(): Promise<BillingConfig> {
    try {
      const record = await this.prisma.siteSettings.findUnique({
        where: { key: BILLING_SETTINGS_KEY },
      });
      if (!record || !record.value || typeof record.value !== 'object') {
        return DEFAULT_BILLING_CONFIG;
      }
      const saved = record.value as Partial<BillingConfig>;
      return {
        ...DEFAULT_BILLING_CONFIG,
        ...saved,
        channels: Array.isArray(saved.channels) && saved.channels.length > 0
          ? saved.channels
          : DEFAULT_BILLING_CONFIG.channels,
      };
    } catch {
      return DEFAULT_BILLING_CONFIG;
    }
  }

  async updateBillingConfig(patch: Partial<BillingConfig>): Promise<BillingConfig> {
    const current = await this.getBillingConfig();
    const next: BillingConfig = {
      ...current,
      ...patch,
      platformFeePaise: Math.max(0, Math.round(patch.platformFeePaise ?? current.platformFeePaise)),
      platformFeeWaiverThresholdPaise: Math.max(
        0,
        Math.round(patch.platformFeeWaiverThresholdPaise ?? current.platformFeeWaiverThresholdPaise),
      ),
      codFeePaise: Math.max(0, Math.round(patch.codFeePaise ?? current.codFeePaise)),
      freeShippingThresholdPaise: Math.max(
        0,
        Math.round(patch.freeShippingThresholdPaise ?? current.freeShippingThresholdPaise),
      ),
      flatShippingRatePaise: Math.max(
        0,
        Math.round(patch.flatShippingRatePaise ?? current.flatShippingRatePaise),
      ),
      maxCodOrderValuePaise: Math.max(
        0,
        Math.round(patch.maxCodOrderValuePaise ?? current.maxCodOrderValuePaise),
      ),
      lowValueGstPercent: Math.max(0, Number(patch.lowValueGstPercent ?? current.lowValueGstPercent)),
      highValueGstPercent: Math.max(0, Number(patch.highValueGstPercent ?? current.highValueGstPercent)),
      gstThresholdPaise: Math.max(0, Math.round(patch.gstThresholdPaise ?? current.gstThresholdPaise)),
      channels: Array.isArray(patch.channels) ? patch.channels : current.channels,
    };

    await this.prisma.siteSettings.upsert({
      where: { key: BILLING_SETTINGS_KEY },
      create: {
        key: BILLING_SETTINGS_KEY,
        group: 'billing',
        label: 'Billing, Fees, GST & Channel Rules',
        value: next as unknown as Prisma.InputJsonValue,
      },
      update: {
        value: next as unknown as Prisma.InputJsonValue,
      },
    });

    // Keep default ShippingConfig synced
    const defaultShipping = await this.prisma.shippingConfig.findFirst({ where: { isDefault: true } });
    if (defaultShipping) {
      await this.prisma.shippingConfig.update({
        where: { id: defaultShipping.id },
        data: {
          freeShippingThreshold: next.freeShippingThresholdPaise,
          flatRatePaise: next.flatShippingRatePaise,
        },
      });
    }

    return next;
  }
}
