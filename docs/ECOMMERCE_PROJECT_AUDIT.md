# E-Commerce Website — Complete Project Discovery, UI/UX Audit & Requirements Analysis

> **Target Document**: `docs/ECOMMERCE_PROJECT_AUDIT.md`  
> **Project**: AV Brand Platform (`AV Atelier` Storefront, `AV Admin` Business Control Center, NestJS Backend, BullMQ Worker)  
> **Audit Date**: 2026-11-26  
> **Scope**: Full codebase discovery, page-by-page UI/UX audit, Nike-inspired visual design analysis, feature gap matrix, backend/DB/security/performance/SEO/accessibility/responsive/testing audits, proposed design system, and prioritized implementation roadmap.

---

## 1. Executive Summary

The **AV Brand Platform** is a pnpm monorepo for a single-brand Indian clothing e-commerce business (`AV Atelier`). It is structured into four applications (`apps/backend`, `apps/storefront`, `apps/admin`, `apps/worker`) and four shared packages (`packages/shared-types`, `packages/validation`, `packages/config`, `packages/api-client`).

### Current Maturity Snapshot (Observed Facts)
- **Backend (`apps/backend`)**: Strong architectural foundation. A NestJS 10 Modular Monolith with 27 business modules, a normalized 36-model PostgreSQL + Prisma 5 schema, atomic `SELECT ... FOR UPDATE` inventory reservation, server-side pricing/offer/coupon calculation, Razorpay order/signature/webhook verification, RBAC + TOTP 2FA, and Swagger docs. However, several modules have gaps between API capability and frontend exposure, and automated test coverage is currently minimal (2 unit test suites / 4 tests).
- **Customer Storefront (`apps/storefront`)**: Functional Next.js 15 App Router MVP with 8 routes (`/`, `/products`, `/products/[slug]`, `/checkout`, `/auth/login`, `/auth/register`, `/account`, `/account/orders`, `/account/wishlist`) plus a slide-over `CartDrawer`. While the warm editorial palette (`#fdfaf6` / `#1a1209` / `#8b6914`) is established, the storefront lacks key production UI/UX polish: no mega menu or search modal, no dedicated `/cart`, `/checkout/success`, `/account/addresses`, or `/returns` pages, no Razorpay SDK modal trigger on `/checkout`, no review submission/display UI on PDP, no wishlist toggle button on product cards/PDP, raw `<img>` tags instead of `next/image`, and no Framer Motion micro-interactions yet despite `framer-motion` being installed.
- **Admin Panel (`apps/admin`)**: Functional Next.js 15 App Router control center with 9 routes covering login/2FA, KPIs, products, categories/attributes, inventory quick-restock, promotions, orders, homepage CMS, and staff/audit logs. Missing granular variant/image editors, return/refund management UI, review moderation UI, customer detail views, and CSV exports.
- **Worker (`apps/worker`) & Shared Packages**: `apps/worker` currently processes only `email-queue`; `packages/shared-types`, `packages/validation`, `packages/config`, and `packages/api-client` exist and compile, but `apps/storefront` and `apps/admin` currently define local `api.ts` clients instead of consuming `@av/api-client` and `@av/shared-types`.

---

## 2. Existing Technology Stack

| Layer | Observed Packages & Versions (`package.json`) | Notes / Observations |
|---|---|---|
| **Monorepo** | `pnpm@9.14.2`, TypeScript `^5.7.2` (resolved `5.9.3`), Prettier `^3.4.1`, ESLint `^9.15.0` | `tsconfig.base.json` uses strict mode (`strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`). |
| **Customer Storefront** (`apps/storefront`) | Next.js `^15.1.0` (15.5.29), React `^19.0.0`, Tailwind CSS `^3.4.16`, `@tanstack/react-query` `^5.62.2`, `zustand` `^5.0.2`, `framer-motion` `^11.15.0`, `react-hook-form` `^7.54.0`, `@hookform/resolvers` `^3.9.1`, `zod` `^3.23.8`, `axios` `^1.7.9`, `lucide-react` `^0.468.0` | `framer-motion` and `react-hook-form` are installed but **not yet used** in storefront components. `shadcn/ui` is not initialized. |
| **Admin Panel** (`apps/admin`) | Next.js `^15.1.0` (15.5.29), React `^19.0.0`, Tailwind CSS `^3.4.16`, `@tanstack/react-query` `^5.62.2`, `react-hook-form` `^7.54.0`, `zod` `^3.23.8`, `axios` `^1.7.9`, `lucide-react` `^0.468.0` | Plain Tailwind utility UI; no charting library (e.g. Recharts) or data-table library installed yet. |
| **Backend API** (`apps/backend`) | NestJS `^10.4.7`, Prisma `^5.22.0`, `@nestjs/jwt`, `@nestjs/passport`, `@nestjs/swagger` `^8.1.0`, `@nestjs/throttler` `^6.3.0`, `@nestjs/terminus` `^10.2.3`, `@nestjs/schedule` `^4.1.1`, `ioredis` `^5.4.1`, `bullmq` `^5.28.0`, `bcrypt` `^5.1.1`, `helmet` `^8.0.0`, `compression` `^1.7.5`, `cookie-parser`, `razorpay` `^2.9.5`, `speakeasy` `^2.0.0`, `qrcode`, `nodemailer`, `sharp`, `pino`, `class-validator`, `class-transformer` | `stripe` is listed in `apps/backend/package.json` but unused (Razorpay is the active payment provider). `RedisModule` includes an in-memory fallback when Redis is offline. |
| **Background Worker** (`apps/worker`) | `bullmq` `^5.28.0`, `ioredis` `^5.4.1`, `nodemailer` `^6.9.16` | Processes `email-queue` only. |
| **Database & Infra** | PostgreSQL (`18` locally / `16-alpine` in Docker), Redis (`7-alpine` in Docker), MailDev, pgAdmin, GitHub Actions (`.github/workflows/ci.yml`), Dockerfiles (`infrastructure/docker/`) | Local dev currently runs on native Windows PostgreSQL 18 + in-memory Redis fallback. |
| **Testing** | Jest `^29.7.0`, `ts-jest`, Supertest `^7.0.0`, k6 (`scripts/load-test.js`) | Playwright is not yet installed. |

---

## 3. Project Folder Structure

```text
AV/
├── .github/workflows/ci.yml              # CI: install, prisma generate, tsc, jest, build all apps
├── docker-compose.yml                    # postgres:16-alpine, redis:7-alpine, pgadmin, maildev
├── package.json                          # Root scripts (dev, build, lint, format, db:migrate, db:seed)
├── pnpm-workspace.yaml                   # apps/*, packages/*
├── tsconfig.base.json                    # Strict TS base config
├── README.md
├── apps/
│   ├── backend/
│   │   ├── prisma/
│   │   │   ├── schema.prisma             # 36 models, 15 enums
│   │   │   ├── seed.ts                   # Roles, permissions, Super Admin, attributes, categories, sample product
│   │   │   └── migrations/               # 20261125201004_init, 20261125202110_fix_otp_length
│   │   └── src/
│   │       ├── main.ts                   # Helmet, compression, cookie-parser, CORS, ValidationPipe, Swagger
│   │       ├── app.module.ts             # Imports Config, Throttler, Schedule, Core, and 27 modules
│   │       ├── core/                     # config, database, redis, decorators, filters, guards, health, interceptors
│   │       ├── modules/                  # admin, analytics, attributes, audit, auth, cart, categories, checkout,
│   │       │                             # cms, collections, coupons, inventory, media, notifications, offers,
│   │       │                             # orders, payments, pricing, products, returns, reviews, roles,
│   │       │                             # search, shipping, users, variants, wishlist
│   │       └── shared/                   # constants, dto, utils (money, order-number, slug)
│   ├── storefront/
│   │   └── src/
│   │       ├── app/                      # layout, globals.css, page, products/, checkout/, auth/, account/
│   │       ├── components/               # Header, Footer, CartDrawer, ProductCard, Providers
│   │       ├── lib/api.ts                # Axios client + x-guest-session + formatINR
│   │       └── store/cart.ts             # Zustand cart store
│   ├── admin/
│   │   └── src/
│   │       ├── app/                      # layout, globals.css, page, login/, products/, categories/,
│   │       │                             # inventory/, promotions/, orders/, cms/, staff/
│   │       ├── components/               # AdminProviders, AdminShell
│   │       └── lib/api.ts                # Axios client + av_admin_token
│   └── worker/
│       └── src/main.ts                   # BullMQ email-queue worker
├── packages/
│   ├── shared-types/src/index.ts         # Shared TS interfaces & formatMoney
│   ├── validation/src/index.ts           # Shared Zod schemas
│   ├── config/src/index.ts               # BRAND_CONFIG constants
│   └── api-client/src/index.ts           # createApiClient factory
├── infrastructure/docker/                # Dockerfile.backend, Dockerfile.storefront, Dockerfile.admin
├── scripts/                              # init-db.sql, load-test.js
└── docs/                                 # 14 specification & progress markdown documents
```

---

## 4. Existing Application Architecture

### Backend Architecture
- **Pattern**: NestJS Modular Monolith with URI prefix `/v1` (`app.setGlobalPrefix('v1')`).
- **Cross-Cutting Concerns**:
  - `GlobalExceptionFilter` (`apps/backend/src/core/filters/global-exception.filter.ts`): Normalizes `HttpException` and Prisma `P2002` / `P2025` errors into `{ success: false, error: { code, message, details }, statusCode, timestamp, path }`.
  - `ResponseInterceptor` (`apps/backend/src/core/interceptors/response.interceptor.ts`): Wraps responses in `{ success: true, data }` unless `success` is already present.
  - `ValidationPipe`: Global `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`.
  - `JwtAuthGuard` + `RolesGuard`: Global/controller guards honoring `@Public()` and `@Roles(...)` decorators.
  - `ThrottlerModule`: Global rate limiting (`short: 10/1s`, `medium: 50/10s`, `long: 300/60s`) with stricter `@Throttle()` overrides on auth endpoints.

### Frontend Architecture
- **Storefront (`apps/storefront`)**:
  - Uses Next.js 15 App Router, though **all interactive pages (`page.tsx`, `products/page.tsx`, `products/[slug]/page.tsx`, `checkout/page.tsx`, `account/*`) are `'use client'`** using TanStack Query (`@tanstack/react-query`) instead of Server Components / SSR / ISR.
  - **Cart State**: Managed in Zustand (`useCartStore` in `apps/storefront/src/store/cart.ts`), synced with `GET/POST/PATCH/DELETE /v1/cart` using `x-guest-session` UUID stored in `localStorage`.
  - **Auth State**: JWT `accessToken` stored in `localStorage` (`av_access_token`) and attached via Axios request interceptor (`apps/storefront/src/lib/api.ts`). Refresh token is set by backend as an `httpOnly` cookie (`refresh_token` on path `/v1/auth`), but **no Axios 401 refresh interceptor** is implemented on the frontend yet.
- **Admin Panel (`apps/admin`)**:
  - Client-rendered Next.js 15 App Router wrapped in `AdminShell` (`apps/admin/src/components/AdminShell.tsx`), storing `av_admin_token` in `localStorage`.

---

## 5. Existing Pages and Features

### Storefront Routes (`apps/storefront/src/app/`)
| Route | File | Implemented Features |
|---|---|---|
| `/` | `page.tsx` | Hero banner (from `/cms/homepage` with static fallback), 3-card category trio (hardcoded Men/Women/Kids links & images), New Arrivals 4-column grid (`/products/new-arrivals?limit=4`). |
| `/products` | `products/page.tsx` | Search input (`q`), category select (hardcoded Men/Women/Kids), size select (`XS`–`XXL`), sort select (`newest`/`popular`), 4-col `ProductCard` grid, loading skeleton, empty state reset. |
| `/products/[slug]` | `products/[slug]/page.tsx` | Product detail with cover image + gallery thumbnails, MRP/selling price, variant selector buttons, SKU & live stock count, Add to Bag button, trust badges, HTML garment description. |
| `/checkout` | `checkout/page.tsx` | Saved address radio selection, payment method radio (`RAZORPAY_UPI` / `COD`), order summary sidebar, `POST /checkout/place-order` mutation. |
| `/auth/login` | `auth/login/page.tsx` | Email/password sign-in, guest cart merge (`POST /cart/merge`), redirect to `/account`. |
| `/auth/register` | `auth/register/page.tsx` | Name/email/password registration, redirect to `/account`. |
| `/account` | `account/page.tsx` | User profile greeting, sign out, navigation cards to Orders, Wishlist, Checkout. |
| `/account/orders` | `account/orders/page.tsx` | Order history list with order number, date, status badge, total, and line items. |
| `/account/wishlist` | `account/wishlist/page.tsx` | Saved wishlist product grid. |

### Admin Routes (`apps/admin/src/app/`)
| Route | File | Implemented Features |
|---|---|---|
| `/login` | `login/page.tsx` | Admin email/password login + conditional TOTP 2FA step. |
| `/` | `page.tsx` | 4 KPI cards (Total Revenue, Total Orders, AOV, Low Stock SKUs) + Recent Orders table. |
| `/products` | `products/page.tsx` | Quick-create product form (Title, Category, Status) + Product table. |
| `/categories` | `categories/page.tsx` | Quick-create category form (Name, Parent) + Category hierarchy list + Attributes/values list. |
| `/inventory` | `inventory/page.tsx` | Variant stock table (SKU, On Hand, Reserved, Available, Sold) + `+10 Stock` quick restock button. |
| `/promotions` | `promotions/page.tsx` | Quick-create percentage coupon form + Coupons list + Automatic Offers list. |
| `/orders` | `orders/page.tsx` | Orders table with inline status dropdown (`PENDING_PAYMENT` → `CANCELLED`). |
| `/cms` | `cms/page.tsx` | Create homepage section form + section list with Visible/Hidden toggle. |
| `/staff` | `staff/page.tsx` | Staff list with roles + recent audit logs list. |

---

## 6. Page-by-Page UI/UX Audit

### 6.1 Header & Navigation (`apps/storefront/src/components/Header.tsx`)
1. **Current Implementation**: Top announcement bar + sticky header with mobile hamburger, top-level category links (`/products?category=<slug>`), centered `AV ATELIER` wordmark, and icon links (Search → `/products`, Wishlist, Account, Cart button with badge).
2. **What Looks Good**: Clean editorial proportions, backdrop blur, clear cart count badge.
3. **UI/UX Problems**: Search icon simply navigates to `/products` instead of opening an instant search overlay/autocomplete; mobile menu lacks close-on-outside-click and nested subcategory expansion; no active route indicator.
4. **Missing Elements**: Mega menu dropdown showing subcategories/collections on hover/click, live search modal with `/search/suggestions` autocomplete, user-signed-in indicator.
5. **Functionality Gaps**: Subcategories (e.g. `men-shirts`, `men-jeans`, `women-winter`) are unreachable from the header.
6. **Recommended Improvements**: Add an animated mega menu for top-level categories fetching `/categories` tree, and a full-screen/dropdown search modal wired to `GET /v1/search/suggestions?q=`.
7. **Priority**: **High**.

### 6.2 Homepage (`apps/storefront/src/app/page.tsx`)
1. **Current Implementation**: Renders Hero Banner from `/cms/homepage`, a hardcoded 3-card Category Trio, and a 4-card New Arrivals grid.
2. **What Looks Good**: Strong hero photography and editorial typography (`Playfair Display`).
3. **UI/UX Problems**: Only `HERO_BANNER` from CMS is actually rendered dynamically — `PROMO_BANNER`, `FEATURED_CATEGORIES`, `FEATURED_PRODUCTS`, `TRENDING`, and `COLLECTION_SPOTLIGHT` sections returned by `/cms/homepage` are ignored. The 3-card category section is hardcoded.
4. **Missing Elements**: Dynamic section renderer mapping all `HomepageSectionType` values, Best Sellers / Featured / Editorial Lookbook bands, Newsletter signup band.
5. **Functionality Gaps**: Admin CMS changes to non-hero sections have no effect on the homepage.
6. **Recommended Improvements**: Replace hardcoded sections with a dynamic section loop over `sections` from `/cms/homepage`, rendering each `HomepageSectionType` with dedicated editorial layouts.
7. **Priority**: **Critical**.

### 6.3 Product Listing & Discovery (`apps/storefront/src/app/products/page.tsx`)
1. **Current Implementation**: Client-rendered catalog with search input, hardcoded category/size `<select>` dropdowns, and 4-column `ProductCard` grid.
2. **What Looks Good**: Clean 3:4 portrait card aspect ratio, discount percentage badge, hover image zoom (`group-hover:scale-105`).
3. **UI/UX Problems**: Category, size, and color filters are hardcoded instead of driven by `/categories` and `/attributes?filterable=true`. No price range slider, no color swatch filter, no pagination/load-more controls (hardcapped at default 20), and filter state is not synced to URL query parameters (lost on refresh/back).
4. **Missing Elements**: Sidebar/drawer filter panel, active filter chips with "Clear all", price sorting (`price_asc`, `price_desc` — note backend `ProductsService.listPublic` doesn't sort by variant price yet), pagination/infinite scroll, quick-add/wishlist heart on `ProductCard`.
5. **Functionality Gaps**: Missing `/collections/[slug]` and `/search` routes.
6. **Recommended Improvements**: Sync filters with URL search params, populate filters dynamically from `/categories` and `/attributes?filterable=true`, add pagination, and add wishlist heart + quick-size hover on `ProductCard`.
7. **Priority**: **High**.

### 6.4 Product Detail Page (`apps/storefront/src/app/products/[slug]/page.tsx`)
1. **Current Implementation**: 2-column layout (7-col gallery, 5-col info), variant pill buttons, SKU/stock readout, Add to Bag button, trust badges, HTML description.
2. **What Looks Good**: Clear price/MRP display, out-of-stock variant disabling, clean typography.
3. **UI/UX Problems**: Gallery thumbnails are non-interactive (clicking a thumbnail doesn't switch the main image; no zoom/lightbox); variant selector lists combined strings (`Espresso Black / M`) rather than separate Color swatches + Size pills; no sticky mobile Add-to-Bag bar.
4. **Missing Elements**: Interactive image switcher + zoom, Size Guide modal, Wishlist toggle button, Customer Reviews & Ratings list + submission form (`/products/:id/reviews`), Related Products (`GET /products/:slug/related`), Back-in-stock alert form when out of stock.
5. **Functionality Gaps**: Users cannot submit/read reviews, save to wishlist from PDP, or view related products.
6. **Recommended Improvements**: Split variant selection into Color swatches + Size buttons, wire interactive gallery + lightbox, add Reviews, Related Products, and Wishlist button.
7. **Priority**: **Critical**.

### 6.5 Shopping Cart Drawer (`apps/storefront/src/components/CartDrawer.tsx`) & `/cart`
1. **Current Implementation**: Slide-over drawer with item list, quantity `+/-`, remove button, coupon form, and totals.
2. **What Looks Good**: Clear breakdown of subtotal, discount, shipping, and total; inline coupon feedback.
3. **UI/UX Problems**: No dedicated `/cart` page; no backdrop click-to-close or Escape key handler; no free-shipping progress bar (e.g., *"Add ₹X more for complimentary shipping"*).
4. **Missing Elements**: Escape/outside-click dismissal, focus trap, free-shipping progress indicator, `/cart` fallback route.
5. **Priority**: **Medium**.

### 6.6 Checkout (`apps/storefront/src/app/checkout/page.tsx`)
1. **Current Implementation**: Address radio list, `RAZORPAY_UPI` / `COD` radio, order summary, `Complete Order` button.
2. **What Looks Good**: Clean 2-column layout, server-computed totals.
3. **UI/UX Problems**: **If the user selects `RAZORPAY_UPI` (online payment), `placeOrder.onSuccess` immediately redirects to `/account/orders?placed=true` without opening the Razorpay Checkout SDK modal or calling `POST /v1/payments/verify`!** Also, users with zero addresses cannot add a new address inline during checkout—they are told to go to `/account` (which also lacks an address form!).
4. **Missing Elements**: Inline "Add New Address" form, Razorpay JS SDK integration (`https://checkout.razorpay.com/v1/checkout.js`) + `POST /v1/payments/verify` call, dedicated `/checkout/success` confirmation page, pincode serviceability check (`GET /v1/shipping/serviceability`).
5. **Priority**: **Critical**.

### 6.7 Authentication & Customer Account (`/auth/*`, `/account/*`)
1. **Current Implementation**: Basic email/password login & register, `/account` overview, `/account/orders` list, `/account/wishlist` grid.
2. **UI/UX Problems**: `/account` has no Address Book management UI (users cannot create/edit/delete addresses from the storefront at all); `/account/orders` has no order detail page, tracking timeline, cancel button, or return request button; no forgot-password / reset-password UI; no email/phone OTP verification UI.
3. **Priority**: **Critical**.

### 6.8 Footer (`apps/storefront/src/components/Footer.tsx`)
1. **Current Implementation**: 4-column dark espresso footer with brand bio, links, and contact email.
2. **Missing Elements**: Newsletter subscription input, social links, legal/policy routes (`/privacy-policy`, `/terms`, `/returns-policy`, `/faq`, `/size-guide` currently link to `/account` or `/products`).
3. **Priority**: **Medium**.

### 6.9 Admin Panel (`apps/admin`)
1. **Current Implementation**: Clean slate-50 sidebar shell with 9 functional pages.
2. **UI/UX Problems**: `/products` only creates a bare product (Title/Category/Status)—there is no UI to upload/attach images, edit descriptions/SEO/tags, or create/edit variants and SKUs; `/inventory` only has a hardcoded `+10 Stock` button (no custom quantity/reason/damage adjustment or movement history modal); no `/returns` or `/reviews` moderation pages; no pagination or search on tables.
3. **Priority**: **High**.

---

## 7. Nike-Inspired Design Analysis

Studying **Nike.com** (`https://www.nike.com/`) reveals high-discipline principles we can adapt to **AV Atelier** without losing our luxury Indian fashion identity:

### A. Color Composition & Psychology
- **Nike Principle**: Ultra-high contrast monochrome canvas (`#FFFFFF` / `#F5F5F5` surfaces, `#111111` primary ink/CTAs, `#707072` secondary text) so **product photography is the primary source of color**. Accent colors (`#FF5500` / `#D43F21`) are reserved strictly for urgency badges, sale tags, and error states.
- **Adaptation for AV Atelier**: Keep our warm luxury editorial identity (`#FDFAF6` Warm Ivory canvas + `#1A1209` Deep Espresso primary) instead of sterile pure white/black, while adopting Nike's **strict restraint**: neutral card backgrounds (`#F4EDE3` / `#F5F2ED`), high-contrast dark espresso CTAs (`#1A1209` / `#3D2B1F`), muted warm gold (`#8B6914`) used sparingly for active highlights, and crisp semantic states.

### B. Typography
- **Nike Principle**: Bold, condensed/geometric display headlines with tight tracking (`-0.02em`), paired with ultra-legible neutral sans-serif body (`14px–16px`), and uppercase micro-labels (`11px–12px`, `0.08em–0.14em` tracking) for categories and CTAs.
- **Adaptation for AV Atelier**: Pair **Playfair Display** (editorial fashion authority for H1/H2) with **Inter** (clean UI/body/navigation) and **JetBrains Mono** (SKUs, order numbers). Enforce responsive `clamp()` display sizing and strict line-heights (`1.1` display, `1.6` body).

### C. Layout & Visual Hierarchy
- **Nike Principle**: Full-bleed edge-to-edge hero campaigns (`80vh+`), generous vertical breathing room (`64px–96px` between sections), consistent `3:4` or `4:5` product image cards with zero border clutter, and single-row horizontal carousels on mobile.
- **Adaptation for AV Atelier**: Adopt `max-w-[1440px]` containers for editorial grids, `3:4` borderless product cards with subtle surface contrast (`#F4EDE3`), and clean 2-column mobile / 4-column desktop grids.

### D. Premium Interactions & Animations
- **Nike Principle**: Snappy `200ms–300ms` cubic-bezier transitions, subtle `scale(1.03–1.05)` image zoom on card hover, quick-swatch previews on cards, smooth drawer/mega-menu slides, and skeleton shimmer loaders—never sluggish or distracting.

---

## 8. Proposed Color Palette and Design System

| Token Category | Token Name | HEX Value | Usage |
|---|---|---|---|
| **Primary** | `brand-900` | `#1A1209` | Primary headings, wordmark, dark sections, primary dark buttons |
| **Primary** | `brand-700` | `#3D2B1F` | Primary CTA buttons (`Add to Bag`, `Checkout`) |
| **Secondary** | `brand-100` | `#F7F0E3` | Highlighted banners, coupon badges, subtle fills |
| **Accent** | `brand-500` | `#8B6914` | Eyebrow labels, active links, luxury accents |
| **Accent Hover** | `brand-300` | `#D4A853` | Dark-section accents & highlights |
| **Background** | `surface-primary` | `#FDFAF6` | Main storefront page background (Warm Ivory) |
| **Surface** | `surface-secondary` | `#F4EDE3` | Product card image frames, alternating bands, order summary |
| **Surface** | `surface-card` | `#FFFFFF` | Modals, drawers, form inputs, admin cards |
| **Text** | `ink-primary` | `#1A1209` | Primary headings & body copy (contrast > 15:1 on `#FDFAF6`) |
| **Text** | `ink-secondary` | `#5C4A3A` | Subtitles, metadata, secondary links (contrast > 7:1) |
| **Text** | `ink-muted` | `#8C7A6B` | Placeholders, disabled labels, struck-through MRP |
| **Borders** | `line-subtle` | `#EDE4D8` | Section dividers, header/footer borders |
| **Borders** | `line-default` | `#D4C4B4` | Form input borders, variant pills |
| **Semantic** | `status-success` | `#2D6A4F` | In-stock, coupon applied, delivered |
| **Semantic** | `status-warning` | `#B45309` | Low stock (`<= 5`), pending payment |
| **Semantic** | `status-error` | `#B91C1C` | Validation errors, out-of-stock, destructive actions |
| **Semantic** | `status-info` | `#1D4ED8` | Shipment tracking / informational notices |

### Component & Layout Specifications
- **Buttons**: Sharp-luxury `rounded-[2px]`, uppercase `tracking-[0.14em]`, `text-xs font-semibold`, min height `44px` (`py-3.5 px-7`). States: Default (`bg-brand-700 text-white`), Hover (`bg-brand-900`), Active (`scale-[0.99]`), Disabled (`opacity-40 cursor-not-allowed`).
- **Inputs**: Height `44px`, `border border-line-default rounded-[2px] bg-white px-3.5 text-sm`, Focus (`border-brand-900 ring-1 ring-brand-900`).
- **Grid & Containers**: `max-w-7xl` (`1280px`) or `max-w-[1440px]` for editorial sections; `gap-4 sm:gap-6`; `aspect-[3/4]` product cards.
- **Breakpoints**: `sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`, `2xl: 1536px`.

---

## 9. Animation and Interaction Recommendations

- **Library**: Use the already-installed `framer-motion` (`^11.15.0`) — no new dependencies needed.
- **Recommended Motion Patterns**:
  1. **Cart Drawer & Mobile Nav**: `AnimatePresence` slide-in (`x: '100%' → 0`, `280ms`, `cubic-bezier(0.22, 1, 0.36, 1)`).
  2. **Mega Menu & Modals**: Fade + `y: -8 → 0` (`180ms` ease-out).
  3. **Product Cards**: CSS `transition-transform duration-500 ease-out group-hover:scale-105` on image + subtle quick-action bar reveal on desktop hover.
  4. **Add-to-Bag Feedback**: Micro-pulse on cart badge + temporary `"Added ✓"` button state (`1.2s`).
  5. **Skeleton Loaders**: `animate-pulse` matching exact `aspect-[3/4]` card proportions to prevent CLS.
- **Accessibility**: Wrap app in `<MotionConfig reducedMotion="user">` so `prefers-reduced-motion: reduce` disables all non-essential transforms automatically.

---

## 10. Complete E-Commerce Feature Matrix

| Feature | Backend | Storefront | Admin Panel | Classification |
|---|---|---|---|---|
| Email/Password Registration & Login | `auth` module | `/auth/login`, `/auth/register` | `/login` | **Already Implemented** |
| JWT + Refresh Token Rotation | `auth` module | Access token only (no 401 refresh interceptor) | Access token only | **Partially Implemented** |
| Email / Mobile OTP & Password Reset | `auth` module (logs OTP in dev; SES/MSG91 stubbed) | Missing UI | N/A | **Partially Implemented** |
| Social Auth (Google/Apple) | Missing | Missing | N/A | **Missing** |
| Admin 2FA (TOTP) | `auth` + `admin` modules | N/A | `/login` (no setup UI in `/staff`) | **Partially Implemented** |
| Dynamic Categories & Attributes | `categories` + `attributes` | Hardcoded filters in `/products` | `/categories` (create + list) | **Partially Implemented** |
| Products, Variants & Stock Init | `products` + `variants` | `/products`, `/products/[slug]` | `/products` (no variant/image UI) | **Partially Implemented** |
| Atomic Inventory Reservation & Expiry | `inventory` (`FOR UPDATE` + `@Cron`) | N/A | `/inventory` (`+10` only) | **Partially Implemented** |
| Scheduled Pricing (`PriceRule`) | `pricing` module | Reflected in cart/PDP | Missing UI | **Partially Implemented** |
| Offers (Product/Cat/Coll/B2G1) & Coupons | `offers` + `coupons` | Coupon apply in `CartDrawer` | `/promotions` (coupon create only) | **Partially Implemented** |
| Shopping Cart (User + Guest + Merge) | `cart` module | `CartDrawer` | N/A | **Already Implemented** |
| Address Book (Multiple Addresses) | `users` module (`me/addresses`) | Missing add/edit/delete UI | N/A | **Partially Implemented** |
| Checkout (COD + Razorpay) | `checkout` + `payments` | `/checkout` (COD works; Razorpay SDK missing) | N/A | **Partially Implemented** |
| Order Lifecycle & Cancellation | `orders` module | `/account/orders` (list only) | `/orders` (status select) | **Partially Implemented** |
| Shipping & Pincode Serviceability | `shipping` module (Shiprocket stubbed) | Missing UI | Missing UI | **Partially Implemented** |
| Returns, Exchanges & Refunds | `returns` module (refund API missing) | Missing UI | Missing UI | **Partially Implemented** |
| Wishlist | `wishlist` module | `/account/wishlist` (no toggle btn on cards/PDP) | N/A | **Partially Implemented** |
| Product Reviews & Moderation | `reviews` module | Missing UI | Missing UI | **Partially Implemented** |
| Full-Text Search & Autocomplete | `search` module | Basic `?q=` on `/products` | N/A | **Partially Implemented** |
| Dynamic Homepage CMS | `cms` module | Hero only | `/cms` (basic create + toggle) | **Partially Implemented** |
| Analytics & Audit Logs | `analytics` + `audit` | N/A | `/` & `/staff` | **Already Implemented** |
| Recently Viewed / Back-in-Stock | Schema + `notifications` partial | Missing | N/A | **Partially Implemented** |
| Abandoned Cart / Loyalty / Multi-Currency | Missing | Missing | Missing | **Missing** (Phase 2) |

---

## 11. Backend Architecture Audit

### Strengths
- Clean Modular Monolith separation across 27 modules in `apps/backend/src/modules/`.
- Server-side price, offer, coupon, and shipping calculation in `CartService` and `CheckoutService` (never trusts client totals).
- Atomic `SELECT ... FOR UPDATE` inventory reservation sorted by `variantId` to prevent deadlocks, paired with a 1-minute `@Cron` expiry job.
- Global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`) and `GlobalExceptionFilter`.

### Weaknesses & Recommendations
1. **DTO Validation Gaps**: Several controllers (e.g., `VariantsController`, `CheckoutController`, `OffersController`, `CouponsController`, `CmsController`, `ReturnsController`) accept inline TypeScript interfaces/types (`@Body() body: { ... }`) instead of `class-validator` DTO classes. Because `ValidationPipe` has `whitelist: true`, inline interfaces have **no runtime validation metadata** and `forbidNonWhitelisted` can strip properties or skip validation. **Recommendation**: Create dedicated `class-validator` DTO classes for every `POST`/`PUT`/`PATCH` endpoint.
2. **Product Price Sorting Missing**: `ProductQueryDto` only handles `newest` and `popular` in `ProductsService.listPublic` (`price_asc`/`price_desc` are declared in the DTO type but not implemented).
3. **Cart `GET /v1/cart` Public Side Effect**: `CartController` uses `@Public()` with `@CurrentUser()`. If `JwtAuthGuard` skips verification on `@Public()` routes (`if (isPublic) return true`), **`req.user` is `undefined` even when an `Authorization: Bearer` header is sent!** That means logged-in users calling `GET /v1/cart` or `POST /v1/cart/items` fall back to `guestSessionId` instead of their `userId`! **Recommendation**: Create an `OptionalJwtAuthGuard` that populates `req.user` when a valid Bearer token is present without rejecting anonymous requests.
4. **Shiprocket & Razorpay Refunds**: `ShippingService.createShipment` generates a mock `AWB${Date.now()}` instead of calling Shiprocket's REST API, and `PaymentsService` does not yet expose `processRefund()` to issue Razorpay refunds on approved returns.
5. **Worker Integration**: `apps/backend` does not yet enqueue jobs onto BullMQ `email-queue` (it calls `nodemailer` synchronously or logs in dev), leaving `apps/worker` disconnected from backend events.
6. **Unused Dependency**: `stripe` is in `apps/backend/package.json` despite Razorpay being the chosen gateway.

---

## 12. Database Audit

- **Schema (`apps/backend/prisma/schema.prisma`)**: 36 well-normalized tables using UUID primary keys, `created_at`/`updated_at` timestamps, soft deletes (`deleted_at`), monetary amounts in integer `paise`, and `OrderItem` snapshots for historical accuracy.
- **Observed Gaps**:
  1. **Missing Check Constraints in SQL**: `DATABASE_DESIGN.md` specified `@@check("quantity_on_hand >= 0")`, etc., which Prisma 5 does not natively emit in `schema.prisma`—a raw SQL migration is needed to enforce `CHECK (quantity_on_hand >= 0 AND quantity_reserved >= 0 AND quantity_available >= 0)` at the PostgreSQL level.
  2. **Missing Full-Text GIN Index**: `products` has a GIN index on `tags`, but the `to_tsvector` GIN index on `title || description` from `DATABASE_DESIGN.md` has not been added to a migration yet.
  3. **Return Window Calculation Bug**: `ReturnsService.createReturnRequest` computes the return window from `order.updatedAt` instead of a dedicated `deliveredAt` timestamp on `Order`. Any post-delivery update to `Order` would reset the return window. **Recommendation**: Add `deliveredAt DateTime?` to `Order` when status transitions to `DELIVERED`.
  4. **BackInStockAlert Unique Constraint**: `@@unique([userId, productId, variantId])` has nullable `variantId`; in PostgreSQL `< 15` / default `NULLS DISTINCT`, multiple `NULL` `variantId` rows are allowed. `NotificationsService` passes `variantId ?? ''` in `upsert`, which fails UUID validation (`@db.Uuid`) when `variantId` is omitted!

---

## 13. Security Audit

- **Implemented**: `helmet()`, `compression()`, `bcrypt` (12 rounds), `@nestjs/throttler`, HMAC-SHA256 verification on Razorpay payment verification & webhooks, TOTP 2FA support in `AuthService` + `AdminService`, RBAC `@Roles()` guard, audit logging, and `CORS` origin allowlist.
- **Findings & Risks**:
  1. **Localhost Auth Bypass Risk in `JwtAuthGuard` + `Optional` Routes**: As noted in Section 11, `@Public()` skips JWT parsing completely on `/cart` routes.
  2. **Refresh Token Storage**: Storefront & Admin store `accessToken` in `localStorage` (vulnerable to XSS), and neither app implements automatic token refresh via `/v1/auth/refresh` `httpOnly` cookie when the 15-minute access token expires.
  3. **Missing `PermissionsGuard`**: `Role`, `Permission`, and `RolePermission` tables exist in Prisma, but only `RolesGuard` (checking role names like `SUPER_ADMIN`) is implemented—granular `resource:action` permissions are not enforced.
  4. **Webhook Raw Body**: `WebhooksController.razorpayWebhook` uses `JSON.stringify(req.body)` instead of the raw request buffer (`req.rawBody`). Key ordering differences or whitespace in Razorpay's payload can cause HMAC-SHA256 verification to fail in production. **Recommendation**: Enable `rawBody: true` in `NestFactory.create(AppModule, { rawBody: true })` and verify against `req.rawBody`.
  5. **CSRF & Admin 2FA**: Admin login allows signing in without 2FA if `totpEnabled` is `false` (default for seeded Super Admin).

---

## 14. Performance Audit

- **Storefront Rendering**: Every storefront page (`page.tsx`, `products/page.tsx`, `products/[slug]/page.tsx`) uses `'use client'` + `useQuery`, meaning **zero SSR/ISR HTML content for products/categories** on initial load, hurting LCP and TTFB.
- **Image Optimization**: All images use plain `<img>` tags without `next/image` responsive `sizes`, WebP negotiation, or blur placeholders.
- **Cache Invalidation**: `ProductsService.update` invalidates `products:${slug}`, but `ProductsService.listPublic` does not cache list queries yet; `CmsService.getHomepage` and `CategoriesService.getPublicTree` cache via `RedisService` (with in-memory fallback).
- **Bundle Size**: Storefront First Load JS is ~`103 kB` shared (`129–138 kB` per route), which is healthy.

---

## 15. SEO Audit

- **Current State**: Root `layout.tsx` sets static `title` and `description` metadata.
- **Gaps**:
  - No dynamic `generateMetadata()` on `/products/[slug]` or `/products` (all pages share the same `<title>`).
  - No `robots.txt` or dynamic `sitemap.xml` (`src/app/sitemap.ts`, `src/app/robots.ts`).
  - No JSON-LD `Product` / `Offer` / `BreadcrumbList` structured data.
  - Client-rendered product pages limit crawler visibility compared to Next.js Server Components.

---

## 16. Accessibility Audit

- **Implemented**: `aria-label` on header menu/search/wishlist/account/cart buttons and cart drawer close/remove buttons.
- **Gaps**:
  - `CartDrawer` lacks `role="dialog"`, `aria-modal="true"`, Escape key dismissal, and focus trapping.
  - Several `<label>` elements in `checkout/page.tsx`, `login/page.tsx`, and `admin` forms are not linked via `htmlFor`/`id`.
  - No visible `:focus-visible` ring tokens standardized across custom buttons.
  - No `<MotionConfig reducedMotion="user">` wrapper yet.

---

## 17. Responsive Design Audit

- **320px–480px (Mobile)**: Header collapses to hamburger menu; `ProductCard` grids use `grid-cols-2` cleanly; however, there is **no sticky mobile Add-to-Bag bar** on `/products/[slug]`, and `CartDrawer` uses `max-w-md` (`w-full`) cleanly. Admin panel sidebar (`w-64`) is **fixed-width with no mobile collapse/drawer**, causing horizontal crowding below `768px`.
- **481px–1024px (Tablet/Laptop)**: Storefront transitions cleanly from `grid-cols-2` to `lg:grid-cols-4`. Filter bar on `/products` wraps cleanly via `flex-wrap`.
- **1025px–1441px+ (Desktop/Large)**: Storefront caps at `max-w-7xl` (`1280px`); Hero uses `h-[78vh] min-h-[540px]`.

---

## 18. Code Quality and Testing Audit

- **Code Quality**: Clean TypeScript strictness across backend and frontends (`tsc --noEmit` and `next build` pass with 0 errors). Minor duplication exists between `apps/storefront/src/lib/api.ts`, `apps/admin/src/lib/api.ts`, and `packages/api-client`, as well as local interfaces instead of importing `@av/shared-types`.
- **Existing Tests**:
  - `apps/backend/src/modules/offers/offers.service.spec.ts` (2 unit tests passing).
  - `apps/backend/src/modules/payments/payments.service.spec.ts` (2 unit tests passing).
  - `scripts/load-test.js` (k6 script present, not yet executed against live load).
- **Missing Tests**: Zero integration/Supertest API tests, zero unit tests for `InventoryService` concurrency, `CheckoutService`, `CartService`, `CouponsService`, `AuthService`, and zero Playwright E2E tests.

---

## 19. Missing Features and Functional Gaps

### Critical Functional Gaps
1. **Online Payment Completion**: `/checkout` does not launch Razorpay Checkout SDK or call `POST /v1/payments/verify`.
2. **Authenticated Cart Association**: `@Public()` on `CartController` prevents `JwtAuthGuard` from populating `req.user` when logged-in users add/fetch cart items.
3. **Address Management UI**: Customers cannot add, edit, or delete shipping addresses anywhere in `apps/storefront`.
4. **Admin Product Detail / Variant / Image Editor**: Admins cannot add variants, upload images, or edit product descriptions from `apps/admin/products`.
5. **Webhook Raw Body**: Razorpay webhook verifies `JSON.stringify(req.body)` instead of raw buffer.

### High-Priority Gaps
6. **Dynamic Homepage CMS Rendering** (only `HERO_BANNER` renders on `/`).
7. **Product Reviews & Related Products UI** on PDP + Review moderation in Admin.
8. **Order Detail, Tracking, Cancellation & Return Request UI** in `/account/orders` + Admin `/returns` UI.
9. **Mega Menu & Search Autocomplete Modal** in Storefront `Header`.
10. **JWT 401 Refresh Token Interceptor** in Storefront & Admin API clients.

---

## 20. Recommended Improvements

1. **Fix `OptionalJwtAuthGuard` on `/cart`** and **enable `rawBody: true`** for `/webhooks/razorpay` first (zero breaking changes, fixes core transactional correctness).
2. **Convert Storefront Catalog & PDP data fetching to Next.js Server Components / ISR** with `generateMetadata()`, `sitemap.ts`, `robots.ts`, JSON-LD, and `next/image`.
3. **Unify Storefront & Admin API clients** around `@av/api-client`, `@av/shared-types`, and `@av/validation`, adding a 401 refresh interceptor.
4. **Complete Checkout & Account Flows**: Inline address form, Razorpay SDK modal + `/checkout/success`, order detail/cancel/return UI, and wishlist heart toggles.
5. **Complete Admin Control Center**: Multi-step product/variant/image editor, custom inventory adjustment modal + movement history, returns/refunds management, and review moderation.

---

## 21. Prioritized Implementation Roadmap

| Phase | Focus Area | Dependencies | Affected Modules / Apps | Priority | Acceptance Criteria | Key Risks |
|---|---|---|---|---|---|---|
| **1** | **Critical Architecture & Correctness** | None | `backend` (`auth`, `cart`, `payments`, `returns`, DTOs) | **Critical** | `OptionalJwtAuthGuard` populates `user` on `/cart`; `rawBody: true` on webhooks; `class-validator` DTOs on all endpoints; `deliveredAt` on `Order`. | Breaking DTO strictness if frontend sends extra fields. |
| **2** | **Design System Foundation** | Phase 1 | `storefront` (`tailwind.config.ts`, `globals.css`, UI primitives) | **High** | Standardized Button, Input, Modal/Drawer, Badge, Skeleton components + `<MotionConfig reducedMotion="user">`. | Visual regressions if styles aren't centralized. |
| **3** | **Homepage & Navigation** | Phase 2 | `storefront` (`Header`, `Footer`, `page.tsx`) | **High** | Mega menu from `/categories`, search modal (`/search/suggestions`), all `HomepageSectionType`s rendered dynamically. | Empty CMS sections if DB lacks seed data. |
| **4** | **Product Discovery & Listing** | Phase 2 | `storefront` (`/products`, `/collections/[slug]`), `backend` (`products` price sort) | **High** | URL-synced dynamic filters (`/attributes?filterable=true`), price sorting, pagination, wishlist heart on `ProductCard`. | Query performance under multi-attribute filters. |
| **5** | **Product Detail Experience** | Phase 2 | `storefront` (`/products/[slug]`) | **Critical** | Interactive gallery + zoom, split Color/Size selectors, Size Guide modal, Reviews list/form, Related Products, Back-in-stock alert. | Complex variant matrix state when some combinations don't exist. |
| **6** | **Cart & Checkout** | Phases 1, 5 | `storefront` (`CartDrawer`, `/cart`, `/checkout`, `/checkout/success`) | **Critical** | Inline address form, pincode serviceability check, Razorpay Checkout SDK + `/payments/verify`, COD & online success page. | Razorpay test/prod key mismatch. |
| **7** | **Auth & Customer Dashboard** | Phase 6 | `storefront` (`/auth/*`, `/account/*`) | **High** | 401 refresh interceptor, Address Book CRUD, Order detail/tracking/cancel/return UI, Forgot Password & OTP UI. | Token refresh race conditions on parallel requests. |
| **8** | **Admin Functionality** | Phase 1 | `admin` (`/products/[id]`, `/inventory`, `/returns`, `/reviews`) | **High** | Full product/variant/image editor, stock adjustment modal + history, returns/refunds approval, review moderation, responsive sidebar. | Large form state complexity. |
| **9** | **Animations & Micro-Interactions** | Phases 2–7 | `storefront` (`framer-motion`) | **Medium** | Smooth drawer/modal/mega-menu transitions, add-to-bag micro-feedback, zero CLS. | Over-animation hurting mobile INP. |
| **10** | **Performance, SEO & Accessibility** | Phases 3–5 | `storefront` (SSR/ISR, `next/image`, metadata, `sitemap.ts`) | **High** | Server Components for `/` and `/products/[slug]`, dynamic metadata + JSON-LD, `next/image`, keyboard-accessible modals. | Hydration mismatches on auth/cart state. |
| **11** | **Testing & Production Readiness** | Phases 1–10 | `backend` (Jest/Supertest), `storefront` (Playwright), `scripts/load-test.js` | **Critical** | >80% service unit coverage, Supertest checkout/webhook/concurrency tests, Playwright E2E checkout, k6 load test pass. | Flaky E2E tests if seed state isn't isolated. |

---

## 22. Production Readiness Checklist

- [ ] **Auth & Security**: `OptionalJwtAuthGuard` on cart; 401 refresh interceptor; `rawBody: true` on Razorpay webhook; mandatory Admin 2FA; `PermissionsGuard` enforced; PostgreSQL `CHECK` constraints on `inventory`.
- [ ] **Payments & Shipping**: Live Razorpay keys + webhook secret configured; Razorpay Checkout SDK wired in storefront; Razorpay Refund API wired to approved returns; Shiprocket credentials configured.
- [ ] **Media & Worker**: AWS S3 presigned `PUT` URL generation implemented in `MediaService` + CloudFront domain configured; Backend wired to enqueue emails/alerts to BullMQ `apps/worker`.
- [ ] **SEO & Performance**: Storefront catalog/PDP converted to SSR/ISR with `next/image`, `generateMetadata`, `sitemap.xml`, `robots.txt`, JSON-LD; Redis running in production (no in-memory fallback).
- [ ] **Monitoring & Testing**: Sentry DSN configured; Supertest integration tests for auth/cart/checkout/webhooks passing; Playwright E2E suite passing; k6 load test verified with 0 inventory oversells.

---

## 23. Important Technical Decisions and Open Questions

1. **SSR vs. CSR Auth/Cart Hydration**: Converting `/products` and `/products/[slug]` to Server Components improves SEO and LCP, while keeping `CartDrawer` and wishlist status client-hydrated. Confirm whether guest carts should remain `localStorage` + `x-guest-session` or migrate to an `httpOnly` cookie so SSR can read cart counts.
2. **Checkout Guest Policy**: Backend `Order.userId` is nullable (`guestEmail` exists), but `CheckoutController` currently requires `@UseGuards(JwtAuthGuard)`. Decide whether to enable true **guest checkout** (address + email without login) or keep login-required checkout.
3. **Payment & Shipping Credentials**: Razorpay, Shiprocket, AWS S3/CloudFront, and MSG91 credentials are currently placeholder/empty in `apps/backend/.env`; production go-live requires these keys and live webhook endpoints.
4. **Admin 2FA Enforcement**: Decide whether TOTP 2FA should be mandatory for all admin roles on first login before accessing `/admin/*` endpoints.
