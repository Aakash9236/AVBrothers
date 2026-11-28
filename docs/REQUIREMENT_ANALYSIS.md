# Requirement Analysis

## 1. Functional Requirements

### 1.1 Authentication & Users
- Customer self-registration (email + password, or mobile OTP)
- Email verification via OTP or magic link
- Mobile number verification via OTP
- Login with email/password, mobile OTP
- Password reset via email
- JWT access tokens (short-lived, 15min) + refresh tokens (7d, stored in httpOnly cookie)
- User profile management (name, email, phone, avatar)
- Multiple saved addresses per user (default address)
- Admin login with 2FA (TOTP via authenticator app)
- Role-Based Access Control (RBAC) with granular permissions

**Assumptions**: 
- Social login (Google/Facebook) deferred to Phase 2
- Customers do not have roles — single customer role

### 1.2 Category Management
- Hierarchical categories (up to 3 levels: Category → Subcategory → Sub-subcategory)
- Each category: name, slug, description, image, banner image, SEO meta, visibility, sort order
- Category-specific attribute templates (e.g., "Clothing Size", "Collar Type")
- Soft delete with deactivation

### 1.3 Product Management
- Rich product creation: title, slug, description (rich text), short description
- Multiple images (up to 10 per product), designated cover image
- Product video URL (YouTube/Vimeo or S3)
- Product status: DRAFT, ACTIVE, ARCHIVED
- SEO metadata: meta title, meta description, OG image
- Tags (array, used for search/filtering)
- Collections (many-to-many)
- Featured, New Arrival, Best Seller flags
- Product-level attributes (fabric, care instructions, country of origin, etc.)
- Washcare instructions

### 1.4 Product Variant System
- Variants defined by combination of attribute values (e.g., Size=M + Color=Black = one variant)
- Each variant: SKU, barcode, price, compare-at price, cost price, images, weight, is_default flag
- Attribute types: SELECT, MULTI_SELECT, TEXT, NUMBER, BOOLEAN, COLOR_SWATCH
- Attribute values are managed globally and reused across products
- Product can have 0 variants (simple product) or many variants

### 1.5 Inventory Management
- Per-variant inventory tracking
- Fields: quantity_on_hand, quantity_reserved, quantity_available (computed), quantity_sold, quantity_damaged, quantity_returned
- Stock movement history (audit trail)
- Inventory reservation on checkout initiation (holds stock)
- Reservation expiry (auto-release after 15 minutes of cart abandon)
- Low-stock threshold alerts (configurable per SKU)
- Admin manual stock adjustment with reason

**Critical**: All inventory operations must use PostgreSQL advisory locks or SELECT FOR UPDATE to prevent overselling.

### 1.6 Pricing Engine
- Price fields per variant: mrp (original), selling_price (current), cost_price (internal)
- Scheduled pricing: future price changes with start/end datetime
- Discount calculation order: Product offer → Category offer → Cart-level coupon
- Final price always computed on backend — never trusted from frontend

### 1.7 Offers & Coupons
- **Product-level offers**: % or fixed discount on specific products
- **Category-level offers**: % or fixed on all products in category
- **Cart offers**: minimum cart value triggers discount
- **Buy X Get Y**: Buy 2 get 1 free, etc.
- **Coupon codes**: single-use, multi-use, per-customer limit, expiry, min cart value
- **First-order discount**: applied automatically to customer's first order
- Offer priority (higher priority wins when offers conflict)
- Offer stacking: configurable — can be allowed or restricted
- All offers validated and applied server-side

### 1.8 Shopping Cart
- Persistent cart for logged-in users (stored in DB, synced with Redis cache)
- Anonymous/guest cart stored in localStorage (UUID session), merged on login
- Cart items: variant_id, quantity, price_snapshot
- Real-time inventory validation on add/update
- Coupon application and removal
- Cart expiry: 30 days for logged-in users
- Cart summary: subtotal, discount, shipping, taxes, total

### 1.9 Checkout
- Address selection or new address entry
- Shipping method selection
- Coupon application
- Price recalculation on backend
- Inventory re-validation at order creation time
- Order creation is atomic (inventory reservation + order record)
- Support COD and online payment (Razorpay)

### 1.10 Orders & Payments
**Order lifecycle**: PENDING_PAYMENT → PAYMENT_FAILED | CONFIRMED → PROCESSING → SHIPPED → OUT_FOR_DELIVERY → DELIVERED → CANCELLED | RETURN_REQUESTED → RETURNED
- Razorpay: create order → frontend payment → backend webhook verification
- COD: order confirmed immediately on placement
- Payment idempotency via Razorpay order ID
- Invoice generation (PDF via Puppeteer or html-pdf)
- Duplicate payment prevention via idempotency keys

### 1.11 Shipping
- Shipping configuration: flat rate, free above threshold, weight-based
- Pincode serviceability check
- Shiprocket integration: create shipment, get AWB, tracking
- Tracking status synced via Shiprocket webhook
- Fallback: manual tracking number entry

### 1.12 Returns & Exchanges
- Customer initiates return/exchange from order detail page
- Return eligibility window: configurable (default 7 days from delivery)
- Return reasons: predefined list + custom text
- Admin approval/rejection with reason
- Refund to original payment method (Razorpay refund API) or store credit
- Exchange: new order created, return processed
- Inventory restored on approved return

### 1.13 Customer Experience
- Wishlist (per user, persisted)
- Product reviews + star ratings (1–5); moderation before publish
- Product recommendations: "You may also like" (same category, same tags)
- Recently viewed: stored in Redis per user session (30 items)
- Back-in-stock alert subscription
- Search: full-text search on product title, description, tags
- Filters: category, price range, size, color, in-stock only
- Sorting: relevance, price low-high, price high-low, newest, best sellers

### 1.14 CMS / Homepage Management
- Fully dynamic homepage sections managed by admin
- Section types: HERO_BANNER, PROMO_BANNER, FEATURED_CATEGORIES, FEATURED_PRODUCTS, NEW_ARRIVALS, TRENDING, COLLECTION_SPOTLIGHT, CUSTOM_HTML
- Each section: title, subtitle, CTA text, CTA link, image(s), products/categories, sort_order, is_visible, start_date, end_date
- Multiple homepage layouts possible (future)
- Admin drag-and-drop reordering of sections

### 1.15 Admin Analytics
- Dashboard KPIs: total revenue, orders today/week/month, new customers, avg order value
- Sales trend chart (daily/weekly/monthly)
- Top-selling products & categories
- Inventory health report (low stock, out of stock)
- Customer cohort: new vs. returning
- Coupon usage report
- Return rate by product/category

## 2. Non-Functional Requirements
| Requirement | Target |
|---|---|
| API response time (p95) | < 200ms for read, < 500ms for write |
| Homepage load (LCP) | < 2.5s |
| Uptime | 99.9% |
| Concurrent users | 10,000+ during peak |
| Database | PostgreSQL 16, connection pooling via PgBouncer |
| Security | OWASP Top 10 mitigated |
| Accessibility | WCAG 2.1 AA |

## 3. Business Rules
1. A product must belong to exactly one category (leaf-level)
2. A variant must have at least one attribute value
3. Selling price must be ≤ MRP
4. An order cannot be placed if any item is out of stock
5. Coupons cannot be stacked unless explicitly allowed
6. Returns are only allowed within the configured return window
7. COD is only available for pincodes where COD is enabled
8. Product slug and SKU must be globally unique
9. Admin cannot delete a category that has active products
10. Inventory goes below 0 is NOT permitted (enforced by DB constraint + app logic)

## 4. Technical Assumptions
- Initial deployment: single AWS region (ap-south-1 / Mumbai)
- GST is included in product price (not shown separately in Phase 1; GST module in Phase 2)
- Emails: AWS SES transactional emails
- SMS: MSG91 (OTP delivery)
- Currency: INR only
- Language: English only (multilingual in Phase 2)
- Product images stored on S3, served via CloudFront
- Thumbnail variants generated on upload (Sharp library)

## 5. Open Questions Requiring Business Input
| # | Question | Impact | Default Assumption |
|---|---|---|---|
| Q1 | Should customers be able to review without purchasing? | Review integrity | No — purchase required |
| Q2 | Maximum COD order value? | Risk management | ₹5,000 default, configurable |
| Q3 | Return window (days after delivery)? | Returns policy | 7 days, configurable |
| Q4 | Is exchange allowed for all products or specific ones? | Returns module | All products, configurable |
| Q5 | GST display requirements? | Invoice format | Hidden in Phase 1 |
| Q6 | Loyalty/reward points program? | Customer retention | Phase 2 |
| Q7 | Wholesale/bulk pricing? | Pricing module | Not in Phase 1 |
| Q8 | Minimum order value for free shipping? | Shipping config | ₹999, configurable |
