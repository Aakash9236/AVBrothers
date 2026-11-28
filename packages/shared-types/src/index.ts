// ============================================================
// AV Brothers Platform — Shared TypeScript Types
// ============================================================

// ─── Pagination ──────────────────────────────────────────────
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  cursor?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

// ─── API Response ────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  meta?: PaginationMeta;
  message?: string;
  error?: ApiError;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, string[]>;
}

// ─── User & Auth ─────────────────────────────────────────────
export interface PublicUser {
  id: string;
  email: string | null;
  phone: string | null;
  name: string;
  avatarUrl: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
}

export interface Address {
  id: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isDefault: boolean;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  roles: string[];
  totpEnabled: boolean;
  lastLoginAt: string | null;
}

// ─── Categories ──────────────────────────────────────────────
export interface Category {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  bannerUrl: string | null;
  sortOrder: number;
  isVisible: boolean;
  level: number;
  children?: Category[];
  productCount?: number;
}

// ─── Attributes ──────────────────────────────────────────────
export type AttributeType = 'SELECT' | 'MULTI_SELECT' | 'TEXT' | 'NUMBER' | 'BOOLEAN' | 'COLOR_SWATCH';

export interface Attribute {
  id: string;
  name: string;
  slug: string;
  type: AttributeType;
  unit: string | null;
  isVariantAttribute: boolean;
  isFilterable: boolean;
  sortOrder: number;
  values: AttributeValue[];
}

export interface AttributeValue {
  id: string;
  attributeId: string;
  value: string;
  displayValue: string | null;
  colorHex: string | null;
  sortOrder: number;
}

// ─── Products ────────────────────────────────────────────────
export type ProductStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';

export interface ProductSummary {
  id: string;
  title: string;
  slug: string;
  coverImageUrl: string | null;
  status: ProductStatus;
  category: { id: string; name: string; slug: string };
  defaultVariant: VariantSummary | null;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  tags: string[];
  reviewCount: number;
  averageRating: number | null;
}

export interface ProductDetail extends ProductSummary {
  shortDescription: string | null;
  description: string | null;
  images: ProductImage[];
  attributes: ProductAttributeValue[];
  variants: ProductVariant[];
  metaTitle: string | null;
  metaDescription: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImage {
  id: string;
  url: string;
  altText: string | null;
  sortOrder: number;
  isCover: boolean;
}

export interface ProductAttributeValue {
  attribute: { id: string; name: string; slug: string; type: AttributeType };
  value: AttributeValue | null;
  textValue: string | null;
  numberValue: number | null;
}

// ─── Variants ────────────────────────────────────────────────
export interface VariantSummary {
  id: string;
  sku: string;
  title: string;
  mrpPaise: number;
  sellingPricePaise: number;
  compareAtPricePaise: number | null;
  isDefault: boolean;
  isActive: boolean;
  inventory: { quantityAvailable: number } | null;
  attributes: VariantAttributeValue[];
}

export interface ProductVariant extends VariantSummary {
  barcode: string | null;
  costPricePaise: number | null;
  weightGrams: number | null;
  images: VariantImage[];
}

export interface VariantImage {
  id: string;
  url: string;
  altText: string | null;
  sortOrder: number;
}

export interface VariantAttributeValue {
  attribute: { id: string; name: string; slug: string; type: AttributeType };
  value: AttributeValue;
}

// ─── Cart ────────────────────────────────────────────────────
export interface Cart {
  id: string;
  items: CartItem[];
  couponCode: string | null;
  couponDiscount: number | null;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  totalPaise: number;
  itemCount: number;
}

export interface CartItem {
  id: string;
  productId: string;
  productTitle: string;
  productSlug: string;
  variantId: string;
  variantTitle: string;
  sku: string;
  imageUrl: string | null;
  quantity: number;
  unitPricePaise: number;
  mrpPaise: number;
  totalPaise: number;
  quantityAvailable: number;
}

// ─── Orders ──────────────────────────────────────────────────
export type OrderStatus = 
  | 'PENDING_PAYMENT' | 'PAYMENT_FAILED' | 'CONFIRMED' | 'PROCESSING'
  | 'SHIPPED' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED' 
  | 'RETURN_REQUESTED' | 'RETURNED';

export type PaymentMethod = 
  | 'RAZORPAY_UPI' | 'RAZORPAY_CARD' | 'RAZORPAY_NETBANKING' | 'RAZORPAY_WALLET' | 'COD';

export type PaymentStatus = 'PENDING' | 'CAPTURED' | 'FAILED' | 'REFUNDED' | 'PARTIALLY_REFUNDED';

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  shippingAddress: Address;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  totalPaise: number;
  couponCode: string | null;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  productTitle: string;
  variantTitle: string;
  sku: string;
  imageUrl: string | null;
  quantity: number;
  unitPricePaise: number;
  mrpPaise: number;
  totalPaise: number;
}

// ─── CMS / Homepage ──────────────────────────────────────────
export type HomepageSectionType = 
  | 'HERO_BANNER' | 'PROMO_BANNER' | 'FEATURED_CATEGORIES' 
  | 'FEATURED_PRODUCTS' | 'NEW_ARRIVALS' | 'TRENDING' 
  | 'COLLECTION_SPOTLIGHT' | 'CUSTOM_HTML';

export interface HomepageSection {
  id: string;
  type: HomepageSectionType;
  title: string | null;
  subtitle: string | null;
  ctaText: string | null;
  ctaLink: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isVisible: boolean;
  startDate: string | null;
  endDate: string | null;
  products?: ProductSummary[];
  categories?: Category[];
  config: Record<string, unknown>;
}

// ─── Review ──────────────────────────────────────────────────
export interface Review {
  id: string;
  user: { id: string; name: string; avatarUrl: string | null };
  rating: number;
  title: string | null;
  body: string | null;
  isVerifiedPurchase: boolean;
  isPublished: boolean;
  createdAt: string;
}

// ─── Offers & Coupons ────────────────────────────────────────
export type OfferType = 'PERCENTAGE' | 'FIXED' | 'BUY_X_GET_Y';

export interface Offer {
  id: string;
  name: string;
  type: OfferType;
  value: number;
  minOrderPaise: number | null;
  maxDiscountPaise: number | null;
  startDate: string | null;
  endDate: string | null;
  isActive: boolean;
}

// ─── Utility types ───────────────────────────────────────────
export type Money = {
  paise: number;
  formatted: string; // e.g. "₹1,299"
};

export function formatMoney(paise: number): Money {
  return {
    paise,
    formatted: new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(paise / 100),
  };
}
