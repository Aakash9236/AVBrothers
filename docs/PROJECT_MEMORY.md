# AV Atelier — Project Memory & Technical Source of Truth

> **Purpose**: Single-file reference for everything implemented so far, exact tech stack, end-to-end system flows, database state, commands, credentials, and remaining gaps.  
> **Last Updated**: 2026-11-28

---

## 1. Monorepo Structure & Ports

| App / Package | Path | Port | Purpose |
|---|---|---|---|
| **Customer Storefront** | `apps/storefront` | `3000` | Next.js 15 customer shopping experience |
| **Admin Control Center** | `apps/admin` | `3001` | Next.js 15 business operations & CMS |
| **Backend API** | `apps/backend` | `4000` | NestJS 10 Modular Monolith (`/v1` prefix, Swagger at `/api/docs`) |
| **Background Worker** | `apps/worker` | — | BullMQ `email-queue` processor |
| **Shared Types** | `packages/shared-types` | — | TypeScript interfaces & `formatMoney` |
| **Shared Validation** | `packages/validation` | — | Zod schemas |
| **Shared Config** | `packages/config` | — | `BRAND_CONFIG` constants |
| **Shared API Client** | `packages/api-client` | — | Axios client factory |

---

## 2. Complete Technology Stack (Verified in `package.json`)

- **Monorepo & Tooling**: `pnpm@9.14.2`, TypeScript `5.9.3` (`tsconfig.base.json` strict mode), ESLint `9.39.5`, Prettier `3.4.1`.
- **Backend (`apps/backend`)**:
  - NestJS `10.4.x`, Prisma ORM `5.22.0`, PostgreSQL `18` (local Windows service `postgresql-x64-18`) / `16-alpine` (Docker).
  - Auth & Security: `passport`, `passport-jwt`, `bcrypt` (12 rounds), `speakeasy` + `qrcode` (TOTP 2FA), `helmet`, `compression`, `cookie-parser`, `@nestjs/throttler`.
  - Cache, Queues & Scheduling: `ioredis` (with automatic in-memory fallback in `RedisService` when Redis is offline), `bullmq`, `@nestjs/schedule`.
  - Payments, Media & Email: `razorpay`, `nodemailer`, `sharp`, `pino`.
  - API Docs & Validation: `@nestjs/swagger`, `class-validator`, `class-transformer`, `@nestjs/terminus`.
- **Storefront (`apps/storefront`)**:
  - Next.js `15.5.29` (App Router), React `19`, Tailwind CSS `3.4`, `@tanstack/react-query` `5.62`, `zustand` `5.0`, `framer-motion` `11.15` (`MotionConfig reducedMotion="user"`), `react-hook-form` + `zod`, `axios`, `lucide-react`.
- **Admin Panel (`apps/admin`)**:
  - Next.js `15.5.29` (App Router), React `19`, Tailwind CSS `3.4`, `@tanstack/react-query` `5.62`, `axios`, `lucide-react`.
- **Testing & Load**: Jest `29.7`, `ts-jest`, Supertest `7.x`, k6 (`scripts/load-test.js`).

---

## 3. What Is Implemented Yet (Verified Inventory)

### A. Database (`apps/backend/prisma/schema.prisma`)
- **36 Prisma models & 15 enums** across Users/Addresses, AdminUsers/Roles/Permissions, Categories/Attributes, Products/Variants/Images, Inventory/StockMovements/Reservations, PriceRules, Collections, Offers/Coupons, Carts/CartItems, Orders/OrderItems/OrderTimelines, Payments/Refunds, ShippingConfigs/Shipments, ReturnRequests/ReturnItems, Reviews, Wishlist/RecentlyViewed/BackInStockAlerts, HomepageSections, Notifications, AuditLogs, SiteSettings.
- **Applied Migrations**: `20261125201004_init`, `20261125202110_fix_otp_length`, `20261126165446_add_delivered_at`.
- **Database Constraints & Indexes**: `chk_inventory_non_negative` (`quantity_on_hand >= 0 AND quantity_reserved >= 0 AND quantity_available >= 0`) and GIN full-text index `idx_products_fulltext` on `products`.
- **Seeded Data**: 6 RBAC roles, resource×action permissions, Super Admin (`admin@avbrand.com`), Demo Customer (`customer@avbrand.com` with Mumbai address), Size/Color/Fabric attributes, Men/Women/Kids + subcategory hierarchy, `WELCOME10` coupon, default shipping config (₹99 flat, free ≥ ₹999), 10 active clothing products with 27+ variants & stock, and 3 homepage CMS sections.

### B. Backend Modules (`apps/backend/src/modules/`)
- `auth` & `users`: Customer register/login, JWT access (15m) + rotating refresh cookie (7d) with reuse detection, email/phone OTP, password reset, profile & address book CRUD, Admin login + TOTP 2FA, `AdminCustomersController`.
- `roles`, `admin`, `audit`: Staff creation/deactivation, RBAC `@Roles()` guard, 2FA setup/enable, audit log recording & listing.
- `categories`, `attributes`, `products`, `variants`, `collections`, `media`: 3-level category tree, dynamic attributes/swatches, product CRUD, `price_asc`/`price_desc`/`newest`/`popular` sorting, `collection` filter, variant/SKU creation (auto-creates `Inventory`), S3 upload target presign metadata.
- `inventory` & `pricing`: Atomic `SELECT ... FOR UPDATE` stock reservation, fulfillment, release, manual adjustments with `StockMovement` trail, 1-minute `@Cron` expiry cleanup, scheduled `PriceRule`s.
- `offers` & `coupons`: Product/category/collection/all offers, Percentage/Fixed/Buy-X-Get-Y, priority & stacking, coupon validation (min order, expiry, usage limits, first-order-only).
- `cart` & `checkout`: `OptionalJwtAuthGuard` supporting both authenticated users and `x-guest-session` guests, guest-to-user cart merge, server-side pricing/shipping/discount calculation, atomic checkout (COD & Razorpay order creation).
- `orders`, `payments`, `shipping`, `returns`: Order lifecycle + `deliveredAt` tracking, cancellation (releases stock), Razorpay signature & `rawBody` webhook HMAC-SHA256 verification, `processRefund()`, pincode serviceability, shipment creation, return requests + inventory restoration.
- `reviews`, `wishlist`, `search`, `cms`, `analytics`, `notifications`: Verified-purchase reviews + moderation, wishlist CRUD, product search + suggestions, Redis-cached Homepage CMS, dashboard KPIs, back-in-stock alerts & Nodemailer email support.

### C. Customer Storefront (`apps/storefront` — 25 Built Routes)
- **Layout & Navigation**: Announcement bar, sticky `Header` with animated Mega Menu (`/categories`), `Ctrl+K` Search Overlay (`/search/suggestions`), `CartDrawer` (Escape/backdrop close + free-shipping progress bar), `Footer` with newsletter & policy links, `ToastContainer`.
- **Shopping & Discovery**: Dynamic CMS Homepage (`/`), URL-synced Catalog (`/products`) with category/size/color/in-stock filters & pagination, `/collections/[slug]`, `ProductCard` with wishlist heart & quick-add, full PDP (`/products/[slug]`) with interactive gallery + zoom modal, Size Guide modal, Buy Now, Back-in-Stock alert, Reviews, and Related Products.
- **Cart, Checkout & Account**: `/cart`, `/checkout` (inline Add Address + COD + Razorpay SDK integration), `/checkout/success`, `/auth/login` (with 401 auto-refresh interceptor), `/auth/register`, `/auth/forgot-password`, `/auth/reset-password`, `/account`, `/account/addresses`, `/account/orders`, `/account/orders/[orderNumber]` (timeline, cancel, return request), `/account/wishlist`, plus `/about`, `/contact`, `/faq`, `/size-guide`, `/returns-policy`, `/privacy-policy`, `/terms`, `robots.txt`, `sitemap.xml`.

### D. Admin Panel (`apps/admin` — 15 Built Routes)
- Responsive `AdminShell` sidebar (desktop fixed, mobile drawer).
- `/login` (with 2FA step), `/` (KPIs + recent orders), `/products` & `/products/[id]` (metadata, images, variants/SKUs), `/categories` (hierarchy + attributes), `/inventory` (stock table + quick restock), `/promotions` (coupons + offers), `/orders` (status management), `/returns` (approve / receive & restock / reject), `/reviews` (publish / reject), `/customers` (directory + suspend/activate), `/cms` (sections + visibility), `/staff` (staff + audit logs).

---

## 4. End-to-End System Flows

1. **Auth & Token Refresh Flow**:
   - Login (`POST /v1/auth/login`) → returns `accessToken` (15m, stored in `localStorage`) + `refresh_token` (`httpOnly` cookie on `/v1/auth`).
   - On `401`, `apps/storefront/src/lib/api.ts` calls `POST /v1/auth/refresh`, rotates `refresh_token` in DB (with token-family reuse detection), and retries the original request.
2. **Guest → Authenticated Cart Merge Flow**:
   - Guest actions send `x-guest-session: <uuid>` → `OptionalJwtAuthGuard` leaves `req.user` empty → `CartService` persists under `guestSessionId`.
   - On login, storefront calls `POST /v1/cart/merge` → merges items into `userId` cart and deletes guest cart.
3. **Checkout, Inventory Reservation & Payment Flow**:
   - `POST /v1/checkout/place-order` runs a single Prisma transaction: validates stock with `SELECT ... FOR UPDATE` (sorted by `variantId` to avoid deadlocks), creates `Order` + `OrderItem` price snapshots, inserts `InventoryReservation` (15-min TTL) + `StockMovement`, clears cart.
   - **COD**: Order is `CONFIRMED` and inventory fulfilled immediately.
   - **Razorpay**: Order starts `PENDING_PAYMENT` → client opens Razorpay modal → `POST /v1/payments/verify` + `POST /v1/webhooks/razorpay` (verified via `req.rawBody` HMAC-SHA256) mark order `CONFIRMED` and fulfill stock. Abandoned payments expire after 15m via `@Cron` and release stock.
4. **Return & Refund Flow**:
   - Delivered order (`Order.deliveredAt`) allows customer return request within `RETURN_WINDOW_DAYS` (7 days) → Admin approves & marks `RECEIVED` with `restoreInventory: true` → `StockMovement(RETURNED)` increments `quantityOnHand` & `quantityAvailable`. Admin can trigger `POST /v1/admin/orders/:id/refund` (`PaymentsService.processRefund`).
5. **Dynamic CMS Flow**:
   - Admin updates sections in `/cms` → `CmsService` invalidates `cms:homepage` in Redis → Storefront `/` fetches `GET /v1/cms/homepage` and renders all `HomepageSectionType` blocks dynamically.

---

## 5. Commands, URLs & Credentials

```powershell
# Run all apps in development mode (from repo root)
cd c:\Users\DELL\OneDrive\Desktop\BackendFIle\AV
pnpm dev

# Run backend unit tests & E2E tests
cd c:\Users\DELL\OneDrive\Desktop\BackendFIle\AV\apps\backend
npx jest
npx jest --config ./test/jest-e2e.json
```

- **Storefront**: http://localhost:3000 (`customer@avbrand.com` / `Customer@123`)
- **Admin Panel**: http://localhost:3001 (`admin@avbrand.com` / `Admin@123456`)
- **Backend API**: http://localhost:4000/v1/health | **Swagger**: http://localhost:4000/api/docs

---

## 6. Pending / Production Setup Items
- **External Credentials** (`apps/backend/.env` & `apps/storefront/.env.local`): Live Razorpay keys, AWS S3 + CloudFront, Shiprocket, SMTP/AWS SES, MSG91 SMS OTP, Sentry DSN.
- **Infrastructure**: Local dev runs on Windows PostgreSQL 18 + in-memory Redis fallback; production should use Docker/AWS RDS + Redis 7 + `apps/worker`.
- **Next Testing Milestones**: Playwright E2E browser suite and k6 load-test execution (`scripts/load-test.js`).
