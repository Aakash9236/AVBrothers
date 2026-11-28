import { z } from 'zod';

// ─── Common ──────────────────────────────────────────────────
export const UUIDSchema = z.string().uuid();
export const SlugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid slug format');
export const PhoneSchema = z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian phone number');
export const PincodeSchema = z.string().regex(/^[1-9][0-9]{5}$/, 'Invalid pincode');
export const PositiveInt = z.number().int().positive();
export const NonNegativeInt = z.number().int().nonnegative();

// ─── Auth Schemas ─────────────────────────────────────────────
export const RegisterSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().optional(),
  phone: PhoneSchema.optional(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain uppercase letter')
    .regex(/[0-9]/, 'Must contain number'),
}).refine((d) => d.email || d.phone, {
  message: 'Either email or phone is required',
});

export const LoginSchema = z.object({
  email: z.string().email().optional(),
  phone: PhoneSchema.optional(),
  password: z.string().min(1),
}).refine((d) => d.email || d.phone, {
  message: 'Either email or phone is required',
});

export const ForgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const ResetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
});

export const VerifyOtpSchema = z.object({
  phone: PhoneSchema,
  otp: z.string().length(6).regex(/^\d+$/),
});

// ─── Address Schemas ──────────────────────────────────────────
export const AddressSchema = z.object({
  fullName: z.string().min(2).max(100),
  phone: PhoneSchema,
  addressLine1: z.string().min(5).max(200),
  addressLine2: z.string().max(200).optional(),
  city: z.string().min(2).max(100),
  state: z.string().min(2).max(100),
  pincode: PincodeSchema,
  country: z.string().default('India'),
  isDefault: z.boolean().default(false),
});

// ─── Category Schemas ─────────────────────────────────────────
export const CreateCategorySchema = z.object({
  parentId: UUIDSchema.optional().nullable(),
  name: z.string().min(2).max(100),
  slug: SlugSchema.optional(),
  description: z.string().max(1000).optional(),
  imageUrl: z.string().url().optional().nullable(),
  bannerUrl: z.string().url().optional().nullable(),
  metaTitle: z.string().max(60).optional(),
  metaDescription: z.string().max(160).optional(),
  sortOrder: z.number().int().default(0),
  isVisible: z.boolean().default(true),
});

export const UpdateCategorySchema = CreateCategorySchema.partial();

// ─── Attribute Schemas ────────────────────────────────────────
export const AttributeTypeEnum = z.enum(['SELECT', 'MULTI_SELECT', 'TEXT', 'NUMBER', 'BOOLEAN', 'COLOR_SWATCH']);

export const CreateAttributeSchema = z.object({
  name: z.string().min(2).max(100),
  slug: SlugSchema.optional(),
  type: AttributeTypeEnum,
  unit: z.string().max(20).optional().nullable(),
  isVariantAttribute: z.boolean().default(false),
  isFilterable: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
});

export const CreateAttributeValueSchema = z.object({
  value: z.string().min(1).max(100),
  displayValue: z.string().max(100).optional().nullable(),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Invalid hex color').optional().nullable(),
  sortOrder: z.number().int().default(0),
});

// ─── Product Schemas ──────────────────────────────────────────
export const ProductStatusEnum = z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED']);

export const CreateProductSchema = z.object({
  categoryId: UUIDSchema,
  title: z.string().min(3).max(255),
  slug: SlugSchema.optional(),
  description: z.string().optional().nullable(),
  shortDescription: z.string().max(500).optional().nullable(),
  status: ProductStatusEnum.default('DRAFT'),
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  tags: z.array(z.string().max(50)).max(20).default([]),
  metaTitle: z.string().max(60).optional().nullable(),
  metaDescription: z.string().max(160).optional().nullable(),
  sortOrder: z.number().int().default(0),
});

// ─── Variant Schemas ──────────────────────────────────────────
export const CreateVariantSchema = z.object({
  sku: z.string().min(1).max(100),
  barcode: z.string().max(100).optional().nullable(),
  mrpPaise: PositiveInt,
  sellingPricePaise: PositiveInt,
  costPricePaise: PositiveInt.optional().nullable(),
  compareAtPricePaise: PositiveInt.optional().nullable(),
  weightGrams: PositiveInt.optional().nullable(),
  isDefault: z.boolean().default(false),
  attributes: z.array(z.object({
    attributeId: UUIDSchema,
    attributeValueId: UUIDSchema,
  })).min(1),
}).refine(
  (d) => d.sellingPricePaise <= d.mrpPaise,
  { message: 'Selling price cannot exceed MRP', path: ['sellingPricePaise'] }
);

// ─── Cart Schemas ─────────────────────────────────────────────
export const AddToCartSchema = z.object({
  variantId: UUIDSchema,
  quantity: z.number().int().min(1).max(10),
});

export const UpdateCartItemSchema = z.object({
  quantity: z.number().int().min(1).max(10),
});

export const ApplyCouponSchema = z.object({
  couponCode: z.string().min(3).max(50).toUpperCase(),
});

// ─── Checkout Schemas ─────────────────────────────────────────
export const PlaceOrderSchema = z.object({
  addressId: UUIDSchema,
  paymentMethod: z.enum(['RAZORPAY_UPI', 'RAZORPAY_CARD', 'RAZORPAY_NETBANKING', 'RAZORPAY_WALLET', 'COD']),
  couponCode: z.string().optional(),
  notes: z.string().max(500).optional(),
});

// ─── Review Schemas ───────────────────────────────────────────
export const CreateReviewSchema = z.object({
  productId: UUIDSchema,
  rating: z.number().int().min(1).max(5),
  title: z.string().max(100).optional(),
  body: z.string().max(2000).optional(),
});

// ─── Coupon Schemas ───────────────────────────────────────────
export const CreateCouponSchema = z.object({
  code: z.string().min(3).max(50).toUpperCase(),
  description: z.string().max(255).optional(),
  type: z.enum(['PERCENTAGE', 'FIXED']),
  value: z.number().positive(),
  minOrderPaise: NonNegativeInt.optional(),
  maxDiscountPaise: PositiveInt.optional().nullable(),
  usageLimit: PositiveInt.optional().nullable(),
  perUserLimit: PositiveInt.optional().nullable(),
  startDate: z.string().datetime().optional().nullable(),
  endDate: z.string().datetime().optional().nullable(),
  isActive: z.boolean().default(true),
  isFirstOrderOnly: z.boolean().default(false),
});

// ─── Inventory Schemas ────────────────────────────────────────
export const StockAdjustmentSchema = z.object({
  quantity: z.number().int().refine((n) => n !== 0, 'Quantity must be non-zero'),
  reason: z.string().min(5).max(255),
  type: z.enum(['ADJUSTMENT', 'DAMAGED', 'IN']),
});

// ─── Offer Schemas ────────────────────────────────────────────
export const CreateOfferSchema = z.object({
  name: z.string().min(3).max(100),
  description: z.string().max(255).optional(),
  type: z.enum(['PERCENTAGE', 'FIXED', 'BUY_X_GET_Y']),
  appliesTo: z.enum(['ALL', 'PRODUCTS', 'CATEGORIES', 'COLLECTIONS']),
  value: z.number().positive(),
  buyQuantity: PositiveInt.optional(),
  getQuantity: PositiveInt.optional(),
  minOrderPaise: NonNegativeInt.optional(),
  maxDiscountPaise: PositiveInt.optional().nullable(),
  productIds: z.array(UUIDSchema).optional(),
  categoryIds: z.array(UUIDSchema).optional(),
  collectionIds: z.array(UUIDSchema).optional(),
  priority: z.number().int().default(0),
  isStackable: z.boolean().default(false),
  startDate: z.string().datetime().optional().nullable(),
  endDate: z.string().datetime().optional().nullable(),
  isActive: z.boolean().default(true),
});

// ─── CMS Schemas ──────────────────────────────────────────────
export const HomepageSectionTypeEnum = z.enum([
  'HERO_BANNER', 'PROMO_BANNER', 'FEATURED_CATEGORIES', 
  'FEATURED_PRODUCTS', 'NEW_ARRIVALS', 'TRENDING', 
  'COLLECTION_SPOTLIGHT', 'CUSTOM_HTML'
]);

export const CreateHomepageSectionSchema = z.object({
  type: HomepageSectionTypeEnum,
  title: z.string().max(100).optional().nullable(),
  subtitle: z.string().max(255).optional().nullable(),
  ctaText: z.string().max(50).optional().nullable(),
  ctaLink: z.string().max(255).optional().nullable(),
  imageUrl: z.string().url().optional().nullable(),
  sortOrder: z.number().int().default(0),
  isVisible: z.boolean().default(true),
  startDate: z.string().datetime().optional().nullable(),
  endDate: z.string().datetime().optional().nullable(),
  productIds: z.array(UUIDSchema).optional(),
  categoryIds: z.array(UUIDSchema).optional(),
  config: z.record(z.unknown()).default({}),
  customHtml: z.string().optional().nullable(),
});

// Re-export zod for convenience
export { z };
export type { ZodError, ZodIssue } from 'zod';
