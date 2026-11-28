# AV Atelier — Master Implementation Plan & Architecture Blueprint

> **Document**: `docs/ECOMMERCE_MASTER_IMPLEMENTATION_PLAN.md`  
> **Baseline Audit**: `docs/ECOMMERCE_PROJECT_AUDIT.md`  
> **Target Scale**: 10–20 lakh (1–2 million) registered users, high-concurrency flash/seasonal drops  
> **Last Updated**: 2026-11-26

---

## 1. Complete Project Understanding

AV Atelier is a single-brand Indian luxury clothing e-commerce platform built as a pnpm monorepo:
- **`apps/backend`**: NestJS 10 Modular Monolith REST API (`/v1` prefix, Swagger at `/api/docs`) backed by PostgreSQL + Prisma 5 and Redis (with in-memory dev fallback).
- **`apps/storefront`**: Next.js 15 App Router customer storefront (Warm Ivory `#FDFAF6`, Deep Espresso `#1A1209`, Muted Gold `#8B6914`).
- **`apps/admin`**: Next.js 15 App Router Business Control Center.
- **`apps/worker`**: BullMQ background worker (`email-queue`).
- **`packages/*`**: `@av/shared-types`, `@av/validation`, `@av/config`, `@av/api-client`.

---

## 2. Existing Architecture & Technology Stack

- **Monorepo**: pnpm workspaces (`pnpm@9.14.2`), TypeScript `5.9.3` strict base config.
- **Backend**: NestJS 10, Prisma 5.22, PostgreSQL 18 (local) / 16 (Docker), `ioredis`, `bullmq`, `bcrypt`, `passport-jwt`, `speakeasy` (2FA), `razorpay`, `nodemailer`, `helmet`, `compression`, `@nestjs/throttler`, `@nestjs/schedule`.
- **Frontends**: Next.js 15.5.29, React 19, Tailwind CSS 3.4, TanStack Query v5, Zustand v5 (`storefront`), `framer-motion` (installed, unused), `react-hook-form` + `zod` (installed, mostly unused), `lucide-react`, `axios`.
- **Testing**: Jest + Supertest (`apps/backend`, 2 unit suites / 4 tests), k6 (`scripts/load-test.js`).

---

## 3. Current Implementation Status

### Verified Implemented
- 36-model Prisma schema + 2 migrations (`20261125201004_init`, `20261125202110_fix_otp_length`) + seed script + 10 active products / 27+ variants in PostgreSQL.
- Auth (register, login, refresh rotation, logout, admin login + TOTP 2FA), Users/Addresses API, Roles/Audit API.
- Dynamic Categories, Attributes, Products, Variants, Atomic `SELECT ... FOR UPDATE` Inventory + 15-min expiry cron, Scheduled Pricing, Collections, Offers (%, Fixed, B2G1), Coupons, Cart, Checkout (COD + Razorpay order), Orders, Payments (signature/webhook), Shipping serviceability, Returns, Reviews, Wishlist, Search, CMS, Analytics.
- Basic Storefront & Admin pages building cleanly (`next build` passing).

---

## 4. Functional Gap Analysis

| # | Gap | Severity | Current State | Target State |
|---|---|---|---|---|
| F1 | **Authenticated Cart Bug** | **Critical** | `CartController` uses `@Public()`, so `JwtAuthGuard` skips JWT parsing even when `Authorization` header is present. | `OptionalJwtAuthGuard` parses Bearer token when present, falls back to `x-guest-session`. |
| F2 | **Razorpay Checkout UI** | **Critical** | `/checkout` redirects immediately without opening Razorpay modal or calling `/payments/verify`. | Load Razorpay Checkout JS SDK, open payment modal, call `POST /v1/payments/verify`, handle failure/retry, redirect to `/checkout/success`. |
| F3 | **Storefront Address CRUD** | **Critical** | `/account` & `/checkout` cannot add/edit/delete addresses. | Full Address Book UI on `/account/addresses` and inline "Add Address" modal/form on `/checkout`. |
| F4 | **Admin Product/Variant/Image Editor** | **High** | `/products` only creates bare Title/Category/Status. | Dedicated `/products/[id]` editor for description, tags, SEO, images, and full variant matrix + stock. |
| F5 | **Dynamic Homepage CMS** | **High** | `/` renders only `HERO_BANNER` dynamically. | Render all `HomepageSectionType` sections (`FEATURED_CATEGORIES`, `NEW_ARRIVALS`, `FEATURED_PRODUCTS`, `TRENDING`, `PROMO_BANNER`, `COLLECTION_SPOTLIGHT`) + Newsletter. |
| F6 | **Order Detail, Tracking, Cancel & Returns UI** | **High** | `/account/orders` shows flat list only; no `/returns` in Admin. | `/account/orders/[orderNumber]` with timeline, cancel, return/exchange request; Admin `/returns` + Razorpay refund trigger. |
| F7 | **PDP Reviews, Related, Gallery & Wishlist** | **High** | Non-interactive thumbnails, combined variant pills, no reviews/related/wishlist toggle. | Interactive gallery + zoom, split Color/Size selectors, Size Guide modal, Reviews list/form, Related Products, Wishlist heart. |
| F8 | **Search Modal & Mega Menu** | **Medium** | Search icon links to `/products`; header has flat links. | Animated Mega Menu from `/categories` + Search Overlay wired to `/search/suggestions`. |
| F9 | **Forgot Password / Reset / OTP UI** | **Medium** | Backend endpoints exist; no storefront UI. | `/auth/forgot-password` & `/auth/reset-password` pages. |
| F10 | **Admin Reviews, Customers & Stock History** | **Medium** | Backend endpoints exist; no Admin UI. | `/reviews` moderation, `/customers` view, `/inventory` custom adjustment + movement history modal. |

---

## 5. UI/UX Gap Analysis

- **Critical**: No unified UI primitive library (Button, Input, Modal, Drawer, Toast, Skeleton); `CartDrawer` lacks Escape/backdrop close and focus trap; Admin sidebar is non-responsive on mobile.
- **High**: No `framer-motion` transitions or `<MotionConfig reducedMotion="user">`; `/products` filters are hardcoded instead of driven by `/categories` and `/attributes?filterable=true` and lack URL sync and pagination; no dedicated `/cart` or `/checkout/success` pages; no policy/about/FAQ/contact pages.

---

## 6. Backend & Database Gap Analysis

- **Critical**:
  - `main.ts` missing `rawBody: true` for Razorpay webhook HMAC verification (`WebhooksController` uses `JSON.stringify(req.body)`).
  - Several controllers accept inline TS types instead of `class-validator` DTO classes (bypassing `ValidationPipe`).
- **High**:
  - `ProductsService.listPublic` ignores `sort=price_asc` / `price_desc`.
  - `ReturnsService` computes return window from `order.updatedAt` instead of `Order.deliveredAt`.
  - `PaymentsService` lacks `processRefund()` for Razorpay refunds.
  - `NotificationsService.subscribeBackInStock` passes `''` for nullable UUID `variantId`.
  - PostgreSQL `CHECK` constraints on `inventory` (`quantity_on_hand >= 0`, etc.) and `to_tsvector` GIN index not yet in migrations.
- **Medium**:
  - `apps/backend` does not enqueue BullMQ jobs to `apps/worker` yet.
  - `RolesGuard` checks role names only; granular `PermissionsGuard` not yet enforced.

---

## 7. Security & Payment Gap Analysis

- **Critical**: Webhook raw body verification; Razorpay client-side signature + webhook reconciliation; `OptionalJwtAuthGuard` for cart ownership.
- **High**: Frontends lack automatic 401 refresh interceptor using `/v1/auth/refresh` `httpOnly` cookie; Admin `staff` page lacks 2FA setup/QR enrollment UI.
- **Medium**: Remove unused `stripe` package; add explicit DTO validation on all admin/customer endpoints.

---

## 8. Scalability & Performance Analysis (10–20 Lakh Users Target)

- **Target Modeling**: 1–2M registered users typically equates to ~50k–150k DAU, ~200–1,000 req/s normal browse, and 2,000–5,000 req/s during drops (with 50–200 concurrent checkouts).
- **Bottlenecks & Fixes**:
  - Convert Storefront catalog & PDP to Next.js Server Components / ISR + `next/image` to offload traffic to CDN/edge and improve LCP.
  - Cache `products:list:*` in Redis with tag/pattern invalidation on product/price updates (never cache inventory).
  - Use `SELECT ... FOR UPDATE` + PostgreSQL `CHECK` constraints + BullMQ async email/notification offloading so checkout transactions stay `< 50ms`.
  - Validate with `k6` load tests (`scripts/load-test.js` expanded for checkout concurrency) and document actual measured numbers without unverified claims.

---

## 9. SEO & Accessibility Requirements

- **SEO**: Dynamic `generateMetadata()` on `/products` and `/products/[slug]`, canonical URLs, Open Graph tags, `src/app/sitemap.ts`, `src/app/robots.ts`, JSON-LD (`Product`, `Offer`, `BreadcrumbList`).
- **Accessibility (WCAG 2.2 AA)**: `role="dialog"` + `aria-modal="true"` + Escape/focus management on drawers/modals, `htmlFor`/`id` on all form inputs, visible `focus-visible` rings, `<MotionConfig reducedMotion="user">`, descriptive `alt` text.

---

## 10. Complete Customer-Facing Feature Requirements

1. Editorial CMS-driven Homepage (Hero, Categories, New Arrivals, Best Sellers, Featured, Collections, Promo Banner, Brand Story, Trust Bar, Newsletter).
2. Mega Menu + Search Overlay with live autocomplete + `/search` results.
3. Catalog `/products` & `/collections/[slug]` with dynamic category/size/color/price/in-stock filters, sorting (`newest`, `popular`, `price_asc`, `price_desc`), pagination, URL sync, wishlist heart, quick-add.
4. PDP `/products/[slug]` with interactive gallery + zoom, Color swatches + Size pills, Size Guide modal, live stock, Add to Bag + Buy Now, Wishlist, Reviews + Ratings, Related Products, Back-in-Stock alert.
5. Cart Drawer + `/cart` page + `/checkout` (inline address CRUD, pincode serviceability, coupon, COD & Razorpay SDK) + `/checkout/success`.
6. Customer Auth (`/auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/reset-password`, 401 token refresh) & Account (`/account`, `/account/addresses`, `/account/orders`, `/account/orders/[orderNumber]` with cancel & return requests, `/account/wishlist`).
7. Static/Brand pages (`/about`, `/contact`, `/faq`, `/size-guide`, `/returns-policy`, `/privacy-policy`, `/terms`).

---

## 11. Complete Admin Functionality Requirements

1. Dashboard (`/`) with KPIs, revenue/orders summary, low-stock alerts, recent orders.
2. Products (`/products` & `/products/[id]`) with full create/edit, status toggle, images, SEO, tags, variant matrix, SKU/price/stock creation.
3. Categories & Attributes (`/categories`) with create/edit/delete, attribute value management.
4. Inventory (`/inventory`) with low-stock filter, custom stock adjustment modal (`IN`, `ADJUSTMENT`, `DAMAGED`, reason), movement history modal.
5. Orders (`/orders` & `/orders/[id]`) with detail view, timeline, status update, shipment creation.
6. Returns & Refunds (`/returns`) with approve/reject, inventory restoration, Razorpay refund trigger.
7. Promotions (`/promotions`) with Offers & Coupons create/toggle.
8. CMS (`/cms`) with section create/edit/reorder/visibility toggle.
9. Reviews (`/reviews`) moderation + Staff/Audit (`/staff`) + Customers (`/customers`).

---

## 12. Recommended Technology-Stack Improvements

- **Retain**: NestJS 10, Prisma 5, PostgreSQL, Redis + BullMQ, Next.js 15, Tailwind CSS, TanStack Query, Zustand, Framer Motion, React Hook Form + Zod, Jest/Supertest, k6.
- **Improvements (No unnecessary stack churn)**:
  - Use `framer-motion` (already installed) + `<MotionConfig reducedMotion="user">`.
  - Use `react-hook-form` + `@hookform/resolvers/zod` + `@av/validation` (already installed).
  - Use `next/image` for optimized responsive images.
  - Connect `apps/backend` `NotificationsService` to BullMQ `email-queue` consumed by `apps/worker`.
  - Remove unused `stripe` dependency if appropriate (deferring package removal unless needed, keeping focus on functional upgrades).

---

## 13. Proposed Target Architecture

- **Backend**: Modular Monolith with `OptionalJwtAuthGuard` for mixed guest/auth endpoints (`CartController`), `PermissionsGuard` alongside `RolesGuard`, raw-body HMAC verification on `/webhooks/razorpay`, BullMQ producer in `NotificationsModule`, and Redis cache-aside on catalog lists + details.
- **Storefront**: Hybrid Next.js 15 App Router — Server Components / ISR for SEO-critical pages (`/`, `/products/[slug]`) + Client Components for interactive cart, filters, checkout, and account flows, backed by unified `@av/api-client` with 401 refresh token retry.
- **Admin**: Client-rendered Next.js 15 App Router with responsive mobile drawer, unified `adminApi` with 401 handling, and complete CRUD modals.

---

## 14. Database Design Improvements

1. Add `deliveredAt DateTime? @map("delivered_at")` to `Order` (populated when status transitions to `DELIVERED`) for accurate return window enforcement.
2. Add raw SQL migration for `CHECK (quantity_on_hand >= 0 AND quantity_reserved >= 0 AND quantity_available >= 0)` on `inventory` and `to_tsvector` GIN index on `products`.
3. Fix `BackInStockAlert` lookup/upsert when `variantId` is null (`findFirst` + `create`/`update` instead of passing `''` to a `@db.Uuid` column).

---

## 15. API & Integration Requirements

- All `POST`/`PUT`/`PATCH` endpoints validated via explicit `class-validator` DTOs.
- `GET /v1/products` supports `sort=price_asc|price_desc|newest|popular` + `collection` filter.
- `POST /v1/admin/orders/:id/refund` & return-triggered Razorpay refunds in `PaymentsService`.
- `GET /v1/admin/customers` for Admin Customer Management.
- Razorpay Checkout JS SDK on Storefront `/checkout` + `POST /v1/payments/verify`.

---

## 16. Testing Strategy

- **Backend Unit Tests (Jest)**: `AuthService`, `InventoryService`, `PricingService`, `OffersService`, `CouponsService`, `CartService`, `CheckoutService`, `PaymentsService`, `ReturnsService`.
- **Backend API/Integration Tests (Supertest)**: Full NestJS test module verifying Auth, Cart (guest + auth + merge), Checkout + Inventory reservation, Payment verification & Webhook idempotency.
- **Frontend Build & Type Verification**: `tsc --noEmit` + `next build` across `@av/storefront`, `@av/admin`, `@av/backend`, `@av/worker`, and `packages/*`.
- **Load Testing (k6)**: Expanded `scripts/load-test.js` covering product browsing + concurrent checkout.

---

## 17. Infrastructure & Deployment Strategy

- Local dev: Native PostgreSQL 18 (or `docker-compose.yml` PostgreSQL 16 + Redis 7 + MailDev).
- Production: Multi-stage Dockerfiles (`infrastructure/docker/Dockerfile.*`), AWS RDS PostgreSQL (Multi-AZ + PgBouncer), ElastiCache Redis, S3 + CloudFront, GitHub Actions CI (`.github/workflows/ci.yml`).

---

## 18. Phased Implementation Roadmap & 20. Acceptance Criteria

- **Phase 1 (Critical Backend & Security)**: `OptionalJwtAuthGuard`, `rawBody: true`, `class-validator` DTOs, `deliveredAt` migration + `inventory` CHECK constraints, `price_asc`/`price_desc` sorting, `processRefund()`, Admin customers endpoint, BullMQ email enqueue. *Acceptance*: `tsc --noEmit`, `nest build`, unit + Supertest API tests pass.
- **Phase 2 (Design System Foundation)**: Reusable UI primitives (`Button`, `Input`, `Badge`, `Modal`, `Drawer`, `Toast`, `Skeleton`), `<MotionConfig reducedMotion="user">`, unified API client with 401 refresh. *Acceptance*: `storefront` type-check + build pass.
- **Phase 3 (Homepage & Navigation)**: Dynamic CMS section renderer (all 8 types), Mega Menu, Search Modal with `/search/suggestions`, complete Footer + Newsletter. *Acceptance*: CMS updates reflect live on `/`.
- **Phase 4 (Product Discovery)**: Dynamic URL-synced filters (`/categories`, `/attributes?filterable=true`), price sorting, pagination, `/collections/[slug]`, `/search`, wishlist toggle on `ProductCard`. *Acceptance*: Filters, sort, and pagination query live backend.
- **Phase 5 (Product Detail Experience)**: Interactive gallery + zoom, split Color/Size selectors, Size Guide modal, Buy Now + Add to Bag, Reviews list/form, Related Products, Back-in-stock alert. *Acceptance*: Variant stock, add-to-bag, and reviews work end-to-end.
- **Phase 6 (Cart & Checkout)**: `/cart` page, enhanced `CartDrawer` (a11y + free shipping bar), inline Address form, pincode serviceability, Razorpay Checkout SDK + `/payments/verify`, `/checkout/success`. *Acceptance*: COD & Razorpay test flows create verified orders.
- **Phase 7 (Customer Account)**: `/auth/forgot-password`, `/auth/reset-password`, `/account/addresses`, `/account/orders/[orderNumber]` (timeline, cancel, return request). *Acceptance*: Full self-service customer lifecycle verified.
- **Phase 8 (Admin Control Center)**: Responsive sidebar, `/products/[id]` full editor (images + variants), `/inventory` custom adjustment + history, `/orders/[id]` + `/returns` + `/reviews` + `/customers`. *Acceptance*: Full business operations manageable without code.
- **Phase 9–11 (Perf, SEO, A11y, Testing & Prod Readiness)**: SSR/ISR metadata + JSON-LD + `sitemap.ts` + `robots.ts` + `next/image`, Jest/Supertest suite, k6 load test, full monorepo build & changelog. *Acceptance*: All tests & production builds pass with 0 critical bugs.

---

## 19. Dependencies, Risks & Migration Strategy

- **Migration Safety**: Additive Prisma migration (`deliveredAt` nullable + `CHECK` constraints) ensures zero data loss on existing `avbrand` rows.
- **API Backward Compatibility**: Keep all `/v1/*` routes and `{ success, data, meta }` response envelopes intact; only add optional fields/endpoints and fix `OptionalJwtAuthGuard` on `/cart`.
- **External Credentials**: Razorpay, Shiprocket, AWS S3, and MSG91 remain gracefully gated behind env vars with test-mode/dev fallbacks documented clearly.
