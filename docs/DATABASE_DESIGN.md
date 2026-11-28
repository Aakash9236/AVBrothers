# Database Design

## 1. Design Principles
- PostgreSQL 16 as the primary relational database
- Normalized schema (3NF) for transactional data
- JSONB used selectively for truly flexible attribute values only
- UUID primary keys (using `gen_random_uuid()`) for all entities
- `created_at`, `updated_at` on every table (Prisma `@updatedAt`)
- Soft deletes via `deleted_at` timestamp for catalog entities
- All financial amounts stored as INTEGER (paise) to avoid floating-point errors
- Proper indexes on all foreign keys and common query patterns

## 2. Core Schema (Prisma format)

### Users & Auth
```prisma
model User {
  id              String    @id @default(uuid())
  email           String?   @unique
  phone           String?   @unique
  password_hash   String?
  name            String
  avatar_url      String?
  email_verified  Boolean   @default(false)
  phone_verified  Boolean   @default(false)
  is_active       Boolean   @default(true)
  created_at      DateTime  @default(now())
  updated_at      DateTime  @updatedAt
  deleted_at      DateTime?

  addresses       Address[]
  orders          Order[]
  reviews         Review[]
  wishlist        WishlistItem[]
  cart            Cart?
  refresh_tokens  RefreshToken[]
  otp_records     OtpRecord[]
  alerts          BackInStockAlert[]
}

model RefreshToken {
  id          String    @id @default(uuid())
  token_hash  String    @unique  // Store hash, never plaintext
  user_id     String
  user        User      @relation(fields: [user_id], references: [id])
  expires_at  DateTime
  revoked_at  DateTime?
  created_at  DateTime  @default(now())
  user_agent  String?
  ip_address  String?
}

model Address {
  id              String    @id @default(uuid())
  user_id         String
  user            User      @relation(fields: [user_id], references: [id])
  full_name       String
  phone           String
  address_line1   String
  address_line2   String?
  city            String
  state           String
  pincode         String
  country         String    @default("India")
  is_default      Boolean   @default(false)
  created_at      DateTime  @default(now())
  updated_at      DateTime  @updatedAt
}

model AdminUser {
  id              String    @id @default(uuid())
  email           String    @unique
  password_hash   String
  name            String
  avatar_url      String?
  is_active       Boolean   @default(true)
  totp_secret     String?   // Encrypted TOTP secret for 2FA
  totp_enabled    Boolean   @default(false)
  last_login_at   DateTime?
  created_at      DateTime  @default(now())
  updated_at      DateTime  @updatedAt

  roles           AdminUserRole[]
  audit_logs      AuditLog[]
}

model Role {
  id          String    @id @default(uuid())
  name        String    @unique  // e.g., SUPER_ADMIN, PRODUCT_MANAGER
  description String?
  created_at  DateTime  @default(now())

  permissions RolePermission[]
  admin_users AdminUserRole[]
}

model Permission {
  id          String    @id @default(uuid())
  resource    String    // e.g., "products"
  action      String    // e.g., "create", "read", "update", "delete"
  description String?
  created_at  DateTime  @default(now())

  roles       RolePermission[]
  @@unique([resource, action])
}

model RolePermission {
  role_id       String
  permission_id String
  role          Role        @relation(fields: [role_id], references: [id])
  permission    Permission  @relation(fields: [permission_id], references: [id])
  @@id([role_id, permission_id])
}

model AdminUserRole {
  admin_user_id String
  role_id       String
  admin_user    AdminUser   @relation(fields: [admin_user_id], references: [id])
  role          Role        @relation(fields: [role_id], references: [id])
  @@id([admin_user_id, role_id])
}
```

### Category & Attributes
```prisma
model Category {
  id              String      @id @default(uuid())
  parent_id       String?
  parent          Category?   @relation("CategoryTree", fields: [parent_id], references: [id])
  children        Category[]  @relation("CategoryTree")
  name            String
  slug            String      @unique
  description     String?
  image_url       String?
  banner_url      String?
  meta_title      String?
  meta_description String?
  sort_order      Int         @default(0)
  is_visible      Boolean     @default(true)
  level           Int         @default(0)  // 0=root, 1=sub, 2=sub-sub
  created_at      DateTime    @default(now())
  updated_at      DateTime    @updatedAt
  deleted_at      DateTime?

  products        Product[]
  attribute_templates CategoryAttributeTemplate[]
  offers          Offer[]
  homepage_sections HomepageSection[]
}

model Attribute {
  id          String          @id @default(uuid())
  name        String          @unique  // e.g., "Size", "Color", "Fabric"
  slug        String          @unique
  type        AttributeType   // SELECT | MULTI_SELECT | TEXT | NUMBER | BOOLEAN | COLOR_SWATCH
  unit        String?         // e.g., "cm" for dimensions
  is_variant_attribute  Boolean @default(false) // Used to create variants
  is_filterable         Boolean @default(false) // Show in filter panel
  sort_order  Int             @default(0)
  created_at  DateTime        @default(now())

  values      AttributeValue[]
  product_attributes  ProductAttribute[]
  variant_attributes  VariantAttribute[]
  category_templates  CategoryAttributeTemplate[]
}

model AttributeValue {
  id              String      @id @default(uuid())
  attribute_id    String
  attribute       Attribute   @relation(fields: [attribute_id], references: [id])
  value           String      // e.g., "M", "Black", "Cotton"
  display_value   String?     // Human-readable override
  color_hex       String?     // For COLOR_SWATCH type
  sort_order      Int         @default(0)

  product_attributes ProductAttribute[]
  variant_attributes VariantAttribute[]
  @@unique([attribute_id, value])
}

model CategoryAttributeTemplate {
  category_id   String
  attribute_id  String
  is_required   Boolean   @default(false)
  category      Category  @relation(fields: [category_id], references: [id])
  attribute     Attribute @relation(fields: [attribute_id], references: [id])
  @@id([category_id, attribute_id])
}
```

### Products & Variants
```prisma
model Product {
  id                String        @id @default(uuid())
  category_id       String
  category          Category      @relation(fields: [category_id], references: [id])
  title             String
  slug              String        @unique
  description       String?       // Rich text (HTML)
  short_description String?
  cover_image_url   String?
  status            ProductStatus @default(DRAFT)  // DRAFT | ACTIVE | ARCHIVED
  is_featured       Boolean       @default(false)
  is_new_arrival    Boolean       @default(false)
  is_best_seller    Boolean       @default(false)
  tags              String[]      @default([])
  meta_title        String?
  meta_description  String?
  og_image_url      String?
  sort_order        Int           @default(0)
  created_at        DateTime      @default(now())
  updated_at        DateTime      @updatedAt
  deleted_at        DateTime?

  images          ProductImage[]
  attributes      ProductAttribute[]
  variants        ProductVariant[]
  reviews         Review[]
  wishlist_items  WishlistItem[]
  collection_products CollectionProduct[]
  offer_products  OfferProduct[]
  cart_items      CartItem[]
  order_items     OrderItem[]
  homepage_sections HomepageSectionProduct[]
  recently_viewed RecentlyViewedProduct[]
  alerts          BackInStockAlert[]
}

model ProductImage {
  id          String    @id @default(uuid())
  product_id  String
  product     Product   @relation(fields: [product_id], references: [id], onDelete: Cascade)
  url         String
  alt_text    String?
  sort_order  Int       @default(0)
  is_cover    Boolean   @default(false)
  created_at  DateTime  @default(now())
}

model ProductAttribute {
  id                  String          @id @default(uuid())
  product_id          String
  product             Product         @relation(fields: [product_id], references: [id], onDelete: Cascade)
  attribute_id        String
  attribute           Attribute       @relation(fields: [attribute_id], references: [id])
  attribute_value_id  String?
  attribute_value     AttributeValue? @relation(fields: [attribute_value_id], references: [id])
  text_value          String?         // For TEXT type attributes
  number_value        Float?          // For NUMBER type attributes
  @@unique([product_id, attribute_id])
}

model ProductVariant {
  id                String    @id @default(uuid())
  product_id        String
  product           Product   @relation(fields: [product_id], references: [id], onDelete: Cascade)
  sku               String    @unique
  barcode           String?
  title             String    // Auto-generated: "Black / M"
  mrp_paise         Int       // MRP in paise (₹100 = 10000 paise)
  selling_price_paise Int     // Current selling price
  cost_price_paise  Int?      // Internal cost (not shown to customers)
  compare_at_price_paise Int? // Strike-through price if different from MRP
  weight_grams      Int?
  is_default        Boolean   @default(false)
  is_active         Boolean   @default(true)
  created_at        DateTime  @default(now())
  updated_at        DateTime  @updatedAt

  attributes    VariantAttribute[]
  images        VariantImage[]
  inventory     Inventory?
  price_rules   PriceRule[]
  cart_items    CartItem[]
  order_items   OrderItem[]
}

model VariantAttribute {
  variant_id          String
  attribute_id        String
  attribute_value_id  String
  variant             ProductVariant  @relation(fields: [variant_id], references: [id], onDelete: Cascade)
  attribute           Attribute       @relation(fields: [attribute_id], references: [id])
  attribute_value     AttributeValue  @relation(fields: [attribute_value_id], references: [id])
  @@id([variant_id, attribute_id])
}
```

### Inventory
```prisma
model Inventory {
  id                    String          @id @default(uuid())
  variant_id            String          @unique
  variant               ProductVariant  @relation(fields: [variant_id], references: [id])
  quantity_on_hand      Int             @default(0)
  quantity_reserved     Int             @default(0)
  quantity_available    Int             @default(0)  // Computed: on_hand - reserved
  quantity_sold         Int             @default(0)
  quantity_damaged      Int             @default(0)
  quantity_returned     Int             @default(0)
  low_stock_threshold   Int             @default(5)
  low_stock_alert_sent  Boolean         @default(false)
  updated_at            DateTime        @updatedAt

  movements     StockMovement[]
  reservations  InventoryReservation[]

  @@check("quantity_on_hand >= 0")
  @@check("quantity_reserved >= 0")
  @@check("quantity_available >= 0")
}

model StockMovement {
  id              String              @id @default(uuid())
  inventory_id    String
  inventory       Inventory           @relation(fields: [inventory_id], references: [id])
  type            StockMovementType   // IN | OUT | RESERVED | RELEASED | ADJUSTMENT | DAMAGED | RETURNED
  quantity        Int                 // Always positive; direction determined by type
  reference_type  String?             // "ORDER", "RETURN", "MANUAL_ADJUSTMENT"
  reference_id    String?
  reason          String?
  performed_by    String?             // admin_user_id if manual
  created_at      DateTime            @default(now())
}

model InventoryReservation {
  id              String    @id @default(uuid())
  inventory_id    String
  inventory       Inventory @relation(fields: [inventory_id], references: [id])
  order_id        String?
  cart_session_id String?
  quantity        Int
  expires_at      DateTime  // 15 minutes from creation
  status          ReservationStatus @default(ACTIVE)  // ACTIVE | FULFILLED | EXPIRED | RELEASED
  created_at      DateTime  @default(now())
}
```

### Orders & Payments
```prisma
model Order {
  id                  String        @id @default(uuid())
  order_number        String        @unique  // Human-readable: AV-2024-001234
  user_id             String?
  user                User?         @relation(fields: [user_id], references: [id])
  guest_email         String?
  status              OrderStatus
  payment_method      PaymentMethod
  payment_status      PaymentStatus
  
  // Snapshot of address at order time
  shipping_address    Json
  billing_address     Json?
  
  // Pricing (all in paise)
  subtotal_paise      Int
  discount_paise      Int           @default(0)
  shipping_paise      Int           @default(0)
  tax_paise           Int           @default(0)
  total_paise         Int
  
  coupon_id           String?
  coupon_code         String?
  coupon_discount_paise Int?
  
  notes               String?
  cancel_reason       String?
  created_at          DateTime      @default(now())
  updated_at          DateTime      @updatedAt

  items         OrderItem[]
  payment       Payment?
  shipments     Shipment[]
  returns       ReturnRequest[]
  timeline      OrderTimeline[]
}

model OrderItem {
  id              String          @id @default(uuid())
  order_id        String
  order           Order           @relation(fields: [order_id], references: [id])
  product_id      String
  product         Product         @relation(fields: [product_id], references: [id])
  variant_id      String
  variant         ProductVariant  @relation(fields: [variant_id], references: [id])
  
  // Snapshots (preserve historical accuracy)
  product_title         String
  variant_title         String
  sku                   String
  image_url             String?
  
  quantity              Int
  unit_price_paise      Int       // Actual price paid per unit
  mrp_paise             Int       // For display/invoice
  discount_paise        Int       @default(0)
  total_paise           Int
  
  return_status         ReturnItemStatus?
}

model Payment {
  id                    String        @id @default(uuid())
  order_id              String        @unique
  order                 Order         @relation(fields: [order_id], references: [id])
  provider              String        @default("razorpay")
  provider_order_id     String        @unique  // Razorpay order_id
  provider_payment_id   String?       // Razorpay payment_id (after capture)
  provider_signature    String?
  amount_paise          Int
  status                PaymentStatus
  failure_reason        String?
  webhook_received_at   DateTime?
  idempotency_key       String        @unique
  created_at            DateTime      @default(now())
  updated_at            DateTime      @updatedAt
  
  refunds   Refund[]
}
```

## 3. Key Indexes
```sql
-- Product search
CREATE INDEX idx_products_status ON products(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_products_category ON products(category_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_products_slug ON products(slug);
CREATE INDEX idx_products_tags ON products USING GIN(tags);
CREATE INDEX idx_products_fulltext ON products USING GIN(to_tsvector('english', title || ' ' || COALESCE(description, '')));

-- Orders
CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created ON orders(created_at DESC);
CREATE INDEX idx_order_items_order ON order_items(order_id);

-- Inventory
CREATE INDEX idx_inventory_variant ON inventory(variant_id);
CREATE INDEX idx_stock_movements_inventory ON stock_movements(inventory_id, created_at DESC);

-- Reservations
CREATE INDEX idx_reservations_expires ON inventory_reservations(expires_at) WHERE status = 'ACTIVE';
```

## 4. Enums
```prisma
enum ProductStatus { DRAFT ACTIVE ARCHIVED }
enum AttributeType { SELECT MULTI_SELECT TEXT NUMBER BOOLEAN COLOR_SWATCH }
enum OrderStatus { PENDING_PAYMENT PAYMENT_FAILED CONFIRMED PROCESSING SHIPPED OUT_FOR_DELIVERY DELIVERED CANCELLED RETURN_REQUESTED RETURNED }
enum PaymentStatus { PENDING CAPTURED FAILED REFUNDED PARTIALLY_REFUNDED }
enum PaymentMethod { RAZORPAY_UPI RAZORPAY_CARD RAZORPAY_NETBANKING RAZORPAY_WALLET COD }
enum StockMovementType { IN OUT RESERVED RELEASED ADJUSTMENT DAMAGED RETURNED }
enum ReservationStatus { ACTIVE FULFILLED EXPIRED RELEASED }
enum ReturnStatus { REQUESTED APPROVED REJECTED PICKUP_SCHEDULED PICKED_UP RECEIVED REFUNDED EXCHANGED }
enum ReturnItemStatus { NONE RETURN_REQUESTED RETURNED EXCHANGED }
enum HomepageSectionType { HERO_BANNER PROMO_BANNER FEATURED_CATEGORIES FEATURED_PRODUCTS NEW_ARRIVALS TRENDING COLLECTION_SPOTLIGHT CUSTOM_HTML }
enum OfferType { PERCENTAGE FIXED BUY_X_GET_Y }
enum OfferAppliesTo { ALL PRODUCTS CATEGORIES COLLECTIONS }
enum NotificationType { ORDER_CONFIRMED PAYMENT_FAILED SHIPPED DELIVERED RETURN_STATUS OTP BACK_IN_STOCK LOW_STOCK }
```
