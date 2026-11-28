import { Injectable, BadRequestException, NotFoundException, Optional } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { OffersService } from '../offers/offers.service';
import { CouponsService } from '../coupons/coupons.service';
import { PricingService } from '../pricing/pricing.service';
import { BillingSettingsService, DEFAULT_BILLING_CONFIG } from '../pricing/billing-settings.service';
import { GstTaxService } from '../pricing/gst-tax.service';

@Injectable()
export class CartService {
  constructor(
    private prisma: PrismaService,
    private offers: OffersService,
    private coupons: CouponsService,
    private pricing: PricingService,
    @Optional() private billingSettings?: BillingSettingsService,
    @Optional() private gstTax?: GstTaxService,
  ) {}

  async getOrCreateCart(userId?: string, guestSessionId?: string) {
    if (!userId && !guestSessionId) {
      throw new BadRequestException('User or guest session ID required');
    }

    let cart = await this.prisma.cart.findFirst({
      where: userId ? { userId } : { guestSessionId },
    });

    if (!cart) {
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      try {
        cart = await this.prisma.cart.create({
          data: {
            userId,
            guestSessionId: userId ? undefined : guestSessionId,
            expiresAt,
          },
        });
      } catch (err: unknown) {
        // Handle concurrent cart creation race on unique guest_session_id / user_id
        if ((err as { code?: string })?.code === 'P2002') {
          cart = await this.prisma.cart.findFirst({
            where: userId ? { userId } : { guestSessionId },
          });
        }
        if (!cart) throw err;
      }
    }

    return this.buildCartSummary(cart.id, userId);
  }

  async addItem(
    variantId: string,
    quantity: number,
    userId?: string,
    guestSessionId?: string,
  ) {
    if (quantity < 1 || quantity > 10) {
      throw new BadRequestException('Quantity must be between 1 and 10');
    }

    const variant = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { product: true, inventory: true },
    });
    if (!variant || !variant.isActive || variant.product.status !== 'ACTIVE' || variant.product.deletedAt) {
      throw new NotFoundException('Product variant not available');
    }

    const available = variant.inventory?.quantityAvailable ?? 0;
    if (available < quantity) {
      throw new BadRequestException(`Only ${available} units available in stock`);
    }

    const cartSummary = await this.getOrCreateCart(userId, guestSessionId);
    const existingItem = await this.prisma.cartItem.findUnique({
      where: { cartId_variantId: { cartId: cartSummary.id, variantId } },
    });

    const newQty = (existingItem?.quantity ?? 0) + quantity;
    if (newQty > available) {
      throw new BadRequestException(`Only ${available} units available in stock`);
    }
    if (newQty > 10) {
      throw new BadRequestException('Maximum 10 units per item allowed');
    }

    const effective = await this.pricing.getEffectivePricePaise(variantId);

    if (existingItem) {
      await this.prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQty, priceAtAddPaise: effective.sellingPricePaise },
      });
    } else {
      await this.prisma.cartItem.create({
        data: {
          cartId: cartSummary.id,
          productId: variant.productId,
          variantId,
          quantity,
          priceAtAddPaise: effective.sellingPricePaise,
        },
      });
    }

    return this.buildCartSummary(cartSummary.id, userId);
  }

  async updateItemQuantity(itemId: string, quantity: number, userId?: string, guestSessionId?: string) {
    const cart = await this.prisma.cart.findFirst({
      where: userId ? { userId } : { guestSessionId },
    });
    if (!cart) throw new NotFoundException('Cart not found');

    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cart.id },
      include: { variant: { include: { inventory: true } } },
    });
    if (!item) throw new NotFoundException('Cart item not found');

    const available = item.variant.inventory?.quantityAvailable ?? 0;
    if (quantity > available) {
      throw new BadRequestException(`Only ${available} units available in stock`);
    }

    await this.prisma.cartItem.update({ where: { id: itemId }, data: { quantity } });
    return this.buildCartSummary(cart.id, userId);
  }

  async removeItem(itemId: string, userId?: string, guestSessionId?: string) {
    const cart = await this.prisma.cart.findFirst({
      where: userId ? { userId } : { guestSessionId },
    });
    if (!cart) throw new NotFoundException('Cart not found');

    await this.prisma.cartItem.deleteMany({ where: { id: itemId, cartId: cart.id } });
    return this.buildCartSummary(cart.id, userId);
  }

  async clearCart(userId?: string, guestSessionId?: string) {
    const cart = await this.prisma.cart.findFirst({
      where: userId ? { userId } : { guestSessionId },
    });
    if (!cart) return { cleared: true };

    await this.prisma.$transaction([
      this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } }),
      this.prisma.cart.update({ where: { id: cart.id }, data: { couponId: null } }),
    ]);
    return { cleared: true };
  }

  async mergeGuestCart(userId: string, guestSessionId: string) {
    const guestCart = await this.prisma.cart.findUnique({
      where: { guestSessionId },
      include: { items: true },
    });
    if (!guestCart || guestCart.items.length === 0) return this.getOrCreateCart(userId);

    for (const item of guestCart.items) {
      try {
        await this.addItem(item.variantId, item.quantity, userId);
      } catch {
        // Skip items that are out of stock or exceed limits
      }
    }

    await this.prisma.cart.delete({ where: { id: guestCart.id } });
    return this.getOrCreateCart(userId);
  }

  async applyCoupon(couponCode: string, userId?: string, guestSessionId?: string) {
    const cart = await this.getOrCreateCart(userId, guestSessionId);
    const { coupon } = await this.coupons.validateAndCalculateDiscount(
      couponCode,
      cart.subtotalPaise,
      userId,
    );

    await this.prisma.cart.update({
      where: { id: cart.id },
      data: { couponId: coupon.id },
    });

    return this.buildCartSummary(cart.id, userId);
  }

  async removeCoupon(userId?: string, guestSessionId?: string) {
    const cart = await this.prisma.cart.findFirst({
      where: userId ? { userId } : { guestSessionId },
    });
    if (!cart) throw new NotFoundException('Cart not found');

    await this.prisma.cart.update({ where: { id: cart.id }, data: { couponId: null } });
    return this.buildCartSummary(cart.id, userId);
  }

  async buildCartSummary(cartId: string, userId?: string) {
    const cart = await this.prisma.cart.findUniqueOrThrow({
      where: { id: cartId },
      include: {
        items: {
          orderBy: { createdAt: 'asc' },
          include: {
            product: { select: { id: true, title: true, slug: true, categoryId: true, coverImageUrl: true } },
            variant: { include: { inventory: { select: { quantityAvailable: true } } } },
          },
        },
      },
    });

    let subtotalPaise = 0;
    let totalMrpPaise = 0;
    const offerLines = [];
    const items = [];

    for (const item of cart.items) {
      const effective = await this.pricing.getEffectivePricePaise(item.variantId);
      const lineTotal = effective.sellingPricePaise * item.quantity;
      const lineMrpTotal = effective.mrpPaise * item.quantity;
      subtotalPaise += lineTotal;
      totalMrpPaise += lineMrpTotal;

      offerLines.push({
        productId: item.productId,
        categoryId: item.product.categoryId,
        quantity: item.quantity,
        unitPricePaise: effective.sellingPricePaise,
      });

      items.push({
        id: item.id,
        productId: item.productId,
        productTitle: item.product.title,
        productSlug: item.product.slug,
        variantId: item.variantId,
        variantTitle: item.variant.title,
        sku: item.variant.sku,
        imageUrl: item.product.coverImageUrl,
        quantity: item.quantity,
        unitPricePaise: effective.sellingPricePaise,
        mrpPaise: effective.mrpPaise,
        totalPaise: lineTotal,
        quantityAvailable: item.variant.inventory?.quantityAvailable ?? 0,
      });
    }

    const offerDiscountPaise =
      items.length > 0 ? await this.offers.calculateOfferDiscount(offerLines, subtotalPaise) : 0;

    let couponCode: string | null = null;
    let couponDiscountPaise = 0;
    if (cart.couponId && subtotalPaise > 0) {
      const coupon = await this.prisma.coupon.findUnique({ where: { id: cart.couponId } });
      if (coupon) {
        try {
          const res = await this.coupons.validateAndCalculateDiscount(
            coupon.code,
            subtotalPaise - offerDiscountPaise,
            userId,
          );
          couponCode = coupon.code;
          couponDiscountPaise = res.discountPaise;
        } catch {
          // Coupon no longer valid — detach it
          await this.prisma.cart.update({ where: { id: cart.id }, data: { couponId: null } });
        }
      }
    }

    const billingCfg = this.billingSettings
      ? await this.billingSettings.getBillingConfig()
      : DEFAULT_BILLING_CONFIG;

    const discountPaise = Math.min(subtotalPaise, offerDiscountPaise + couponDiscountPaise);
    const shippingConfig = await this.prisma.shippingConfig.findFirst({ where: { isDefault: true } });
    const afterDiscount = subtotalPaise - discountPaise;
    const freeShippingThresholdPaise =
      shippingConfig?.freeShippingThreshold ?? billingCfg.freeShippingThresholdPaise;
    const flatShippingRatePaise =
      shippingConfig?.flatRatePaise ?? billingCfg.flatShippingRatePaise;

    let shippingPaise = 0;
    if (items.length > 0) {
      shippingPaise = afterDiscount >= freeShippingThresholdPaise ? 0 : flatShippingRatePaise;
    }

    let platformFeePaise = 0;
    if (items.length > 0 && billingCfg.platformFeePaise > 0) {
      const waived =
        billingCfg.platformFeeWaiverThresholdPaise > 0 &&
        afterDiscount >= billingCfg.platformFeeWaiverThresholdPaise;
      platformFeePaise = waived ? 0 : billingCfg.platformFeePaise;
    }

    const mrpDiscountPaise = Math.max(0, totalMrpPaise - subtotalPaise);
    const estimatedGstPaise = items.reduce((sum, item) => {
      if (!this.gstTax) return sum;
      return (
        sum +
        this.gstTax.calculateInclusiveGst(item.totalPaise, item.quantity, 'Maharashtra', {
          lowValueGstPercent: billingCfg.lowValueGstPercent,
          highValueGstPercent: billingCfg.highValueGstPercent,
          gstThresholdPaise: billingCfg.gstThresholdPaise,
        }).totalTaxPaise
      );
    }, 0);

    const shippingSavedPaise =
      items.length > 0 && shippingPaise === 0 ? flatShippingRatePaise : 0;
    const totalSavingsPaise = mrpDiscountPaise + discountPaise + shippingSavedPaise;
    const totalPaise = Math.max(0, afterDiscount + shippingPaise + platformFeePaise);
    const itemCount = items.reduce((s, i) => s + i.quantity, 0);

    return {
      id: cart.id,
      items,
      couponCode,
      couponDiscountPaise,
      offerDiscountPaise,
      totalMrpPaise,
      mrpDiscountPaise,
      subtotalPaise,
      discountPaise,
      shippingPaise,
      freeShippingThresholdPaise,
      flatShippingRatePaise,
      platformFeePaise,
      codFeePaise: items.length > 0 ? billingCfg.codFeePaise : 0,
      estimatedGstPaise,
      totalSavingsPaise,
      totalPaise,
      itemCount,
    };
  }
}
