# Changelog

## [0.2.0] — 2026-11-26 (Master Platform Transformation)
### Added
- **Documentation**: `docs/ECOMMERCE_PROJECT_AUDIT.md`, `docs/ECOMMERCE_MASTER_IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`.
- **Backend**:
  - `OptionalJwtAuthGuard` for mixed guest/authenticated `CartController` routes.
  - `rawBody: true` in `main.ts` + `RawBodyRequest` HMAC verification in `WebhooksController`.
  - `Order.deliveredAt` column + migration `20261126165446_add_delivered_at`, PostgreSQL `CHECK` constraints on `inventory`, and `to_tsvector` GIN index on `products`.
  - `PaymentsService.processRefund()` + `POST /v1/admin/orders/:id/refund`.
  - `ProductsService` `price_asc` / `price_desc` sorting and `collection` filter.
  - `AdminCustomersController` (`GET /v1/admin/customers`, `PATCH /v1/admin/customers/:id/status`).
  - Unit tests (`coupons.service.spec.ts`) & Supertest E2E suite (`test/app.e2e-spec.ts`).
- **Storefront**:
  - Design system UI primitives (`Button`, `Input`, `Modal`, `ToastContainer`), `<MotionConfig reducedMotion="user">`, and automatic 401 refresh token interceptor.
  - Animated Mega Menu (`Header.tsx`), Search Overlay with live suggestions (`Ctrl+K`), Footer with Newsletter subscription.
  - Dynamic CMS Homepage rendering all `HomepageSectionType` sections, Trust Strip, and Best Sellers.
  - Dynamic URL-synced Catalog filters, pagination, `/collections/[slug]`, and `ProductCard` with Wishlist heart & Quick Add.
  - Enhanced PDP with interactive gallery + zoom modal, Size Guide modal, Buy Now, Back-in-Stock alert, Reviews list/form, and Related Products.
  - Accessible `CartDrawer` (Escape/backdrop close + free-shipping progress bar), `/cart`, `/checkout` with inline Address Book & Razorpay SDK, `/checkout/success`.
  - `/auth/forgot-password`, `/auth/reset-password`, `/account/addresses`, `/account/orders/[orderNumber]` (timeline, cancel, return request), and brand/policy pages (`/about`, `/contact`, `/faq`, `/size-guide`, `/returns-policy`, `/privacy-policy`, `/terms`).
  - SEO `robots.ts` and dynamic `sitemap.ts`.
- **Admin Panel**:
  - Responsive mobile drawer sidebar (`AdminShell.tsx`).
  - Full Product & Variant Editor (`/products/[id]`), Returns & Refunds (`/returns`), Review Moderation (`/reviews`), and Customers (`/customers`).
