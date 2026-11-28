# Implementation Plan

## Phase 0: Foundation (Week 1)
- [x] Project structure setup (monorepo with pnpm workspaces)
- [ ] TypeScript configuration (strict mode)
- [ ] ESLint + Prettier configuration
- [ ] Docker Compose (PostgreSQL + Redis + pgAdmin)
- [ ] Environment configuration system
- [ ] Shared packages: shared-types, validation, config
- [ ] NestJS backend skeleton (core module, health check)
- [ ] Prisma schema (complete database design)
- [ ] Database migrations
- [ ] Database seed script
- [ ] Next.js storefront skeleton (App Router, layout, design system)
- [ ] Next.js admin skeleton (App Router, layout, auth wrapper)
- [ ] README with local setup instructions

## Phase 1: Auth & Users (Week 1-2)
- [ ] User registration (email/password)
- [ ] Email OTP verification
- [ ] Mobile OTP (MSG91)
- [ ] JWT + refresh token system
- [ ] Password reset flow
- [ ] Admin authentication + 2FA (TOTP)
- [ ] RBAC system (roles, permissions, guards)
- [ ] User profile endpoints
- [ ] Address management
- [ ] Storefront: Login, Register, Profile pages
- [ ] Admin: Login + 2FA page
- [ ] Unit tests: auth service
- [ ] Integration tests: auth endpoints

## Phase 2: Catalog Foundation (Week 2-3)
- [ ] Category management (CRUD, hierarchical tree)
- [ ] Attribute system (types, values)
- [ ] Product CRUD (all fields, status management)
- [ ] Product image upload (S3 presigned URLs)
- [ ] Product variant system
- [ ] Inventory creation on variant creation
- [ ] Collections management
- [ ] Admin: Category management UI
- [ ] Admin: Attribute management UI
- [ ] Admin: Product create/edit UI (multi-step form)
- [ ] Admin: Variant editor
- [ ] Storefront: Category pages
- [ ] Storefront: Product listing with filters
- [ ] Storefront: Product detail page
- [ ] Tests: catalog endpoints

## Phase 3: Inventory & Pricing (Week 3)
- [ ] Inventory management (stock levels, adjustments)
- [ ] Stock movement history
- [ ] Inventory reservation system
- [ ] Reservation expiry (BullMQ job)
- [ ] Low stock alerts
- [ ] Pricing engine (MRP, selling price, scheduled pricing)
- [ ] Admin: Inventory management UI
- [ ] Admin: Price rules UI
- [ ] Tests: inventory concurrency

## Phase 4: Offers & Coupons (Week 4)
- [ ] Product-level offers
- [ ] Category-level offers
- [ ] Cart-based offers
- [ ] Buy X Get Y logic
- [ ] Coupon system (all types)
- [ ] Offer priority and stacking rules
- [ ] Admin: Offer management UI
- [ ] Admin: Coupon management UI
- [ ] Tests: discount calculation scenarios

## Phase 5: Cart & Checkout (Week 4-5)
- [ ] Cart (persistent, guest, merge on login)
- [ ] Cart validation
- [ ] Coupon application in cart
- [ ] Checkout flow (validate → place order)
- [ ] Address handling at checkout
- [ ] Shipping calculation
- [ ] Inventory reservation on checkout
- [ ] Storefront: Cart drawer
- [ ] Storefront: Checkout multi-step page
- [ ] Tests: cart and checkout flows

## Phase 6: Orders & Payments (Week 5)
- [ ] Razorpay integration (order creation, payment verification)
- [ ] Webhook handling (payment.captured, payment.failed)
- [ ] COD order placement
- [ ] Order lifecycle management
- [ ] Payment records and idempotency
- [ ] Storefront: Payment page (Razorpay SDK)
- [ ] Storefront: Order success page
- [ ] Storefront: Order history and detail
- [ ] Admin: Order management
- [ ] Tests: payment webhook verification

## Phase 7: Shipping, Returns & Refunds (Week 6)
- [ ] Shipping configuration (flat rate, free threshold)
- [ ] Shiprocket integration
- [ ] Shipment creation and tracking
- [ ] Tracking status webhook
- [ ] Return request system
- [ ] Exchange request flow
- [ ] Refund processing (Razorpay refund API)
- [ ] Inventory restoration on return
- [ ] Storefront: Return request flow
- [ ] Storefront: Order tracking
- [ ] Admin: Return management UI
- [ ] Admin: Shipping configuration

## Phase 8: Customer Experience (Week 6-7)
- [ ] Wishlist
- [ ] Product reviews (with moderation)
- [ ] Product recommendations
- [ ] Recently viewed
- [ ] Back-in-stock alerts
- [ ] Full-text search
- [ ] Advanced filters
- [ ] Size guide
- [ ] Newsletter subscription
- [ ] Storefront: Wishlist page
- [ ] Storefront: Search results page
- [ ] Admin: Review moderation

## Phase 9: CMS & Homepage (Week 7)
- [ ] Homepage sections API
- [ ] All section types implemented
- [ ] Banner management
- [ ] Admin: CMS drag-and-drop editor
- [ ] Storefront: Dynamic homepage rendering
- [ ] Cache invalidation on CMS update

## Phase 10: Analytics & Admin Dashboard (Week 7-8)
- [ ] Sales analytics API
- [ ] Customer analytics
- [ ] Inventory reports
- [ ] Admin: Dashboard KPIs
- [ ] Admin: Charts and reports
- [ ] Admin: Audit logs

## Phase 11: Polish & Production Readiness (Week 8-9)
- [ ] E2E tests (Playwright)
- [ ] Load testing (k6)
- [ ] Security audit
- [ ] Performance optimization
- [ ] SEO (sitemap, robots.txt, structured data)
- [ ] Error monitoring (Sentry)
- [ ] Logging (pino + CloudWatch)
- [ ] Docker production images
- [ ] AWS deployment scripts
- [ ] Documentation review

## Implementation Progress File
See `IMPLEMENTATION_PROGRESS.md` for real-time status.
