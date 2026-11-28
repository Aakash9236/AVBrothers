# AV Atelier — Enterprise E-Commerce Backend Architecture & Master Plan

> **Document**: `docs/architecture/AV_ATELIER_BACKEND_MASTER_PLAN.md`  
> **Scope**: Backend Architecture, Database Design, Security, Concurrency, Scalability (10–20 Lakh Users Target), Testing, Infrastructure & Phased Roadmap  
> **Status**: Planning Baseline (No code modified during this phase)  
> **Last Updated**: 2026-11-28

---

## 1. Executive Summary

AV Atelier is a single-brand Indian luxury clothing e-commerce platform built on a **NestJS 10 Modular Monolith** (`apps/backend`), **PostgreSQL + Prisma 5**, **Redis (`ioredis`)**, **BullMQ (`apps/worker`)**, and **Razorpay**.

A deep code-level audit of the existing backend confirms that the foundational structure is sound: 27 NestJS modules, a 36-model normalized PostgreSQL schema, integer-paise financial storage, `SELECT ... FOR UPDATE` inventory reservation, and HMAC-SHA256 Razorpay verification are already in place. However, tracing actual execution paths uncovered **critical transactional, concurrency, compliance, and observability gaps** that must be resolved before scaling toward **10–20 lakh (1–2 million) registered users**:

1. **Checkout & Payment Atomicity**: `CheckoutService.placeOrder` lacks client `Idempotency-Key` enforcement, creates the Razorpay order outside the DB transaction (risking orphaned `PENDING_PAYMENT` orders), and `InventoryService.expireStaleReservations()` expires reservations without transitioning the parent `Order` to `PAYMENT_FAILED`.
2. **Webhook & Financial Integrity**: `PaymentsService.handleRazorpayWebhook` uses string `!==` instead of `crypto.timingSafeEqual`, lacks a `ProcessedWebhookEvent` deduplication table, and lacks an immutable financial ledger (`FinancialTransaction`) and automated settlement reconciliation.
3. **OMS, GST & Shipping**: `Order.taxPaise` is hardcoded to `0` (no Indian CGST/SGST/IGST or PDF GST invoice generation), `ShippingService.createShipment` generates mock `AWB${Date.now()}` instead of calling Shiprocket's API, and `ReturnsService` lacks pickup/QC inspection/exchange order generation.
4. **Event Reliability & Worker Disconnect**: `apps/backend` does not publish domain events via a **Transactional Outbox** to BullMQ (`apps/worker`), so emails/alerts are not reliably retried.
5. **Validation & Authorization**: Several controllers use inline TypeScript types instead of `class-validator` DTOs (bypassing `ValidationPipe`), and `PermissionsGuard` is not implemented despite `RolePermission` tables existing.

**Strategic Direction**: Retain the **NestJS Modular Monolith** and **PostgreSQL + Prisma + Redis + BullMQ** stack (avoiding premature microservices), and evolve it incrementally into an **Event-Driven Modular Monolith** with Transactional Outbox, idempotent checkout/webhooks, multi-warehouse-ready inventory, GST invoicing, and structured observability.

---

## 2. Existing Architecture Assessment

### What Works Well (Retain)
- **Modular Monolith (`apps/backend/src/modules/`)**: Clean separation across 27 domain modules (`auth`, `users`, `admin`, `roles`, `categories`, `attributes`, `products`, `variants`, `inventory`, `pricing`, `collections`, `offers`, `coupons`, `cart`, `checkout`, `orders`, `payments`, `shipping`, `returns`, `reviews`, `wishlist`, `search`, `cms`, `notifications`, `analytics`, `media`, `audit`).
- **Global Prefix & Cross-Cutting Pipeline (`main.ts`)**: `/v1` global prefix, `helmet()`, `compression()`, `cookieParser()`, `GlobalExceptionFilter`, `ResponseInterceptor`, `ThrottlerModule`, and `rawBody: true`.
- **Auth & Cart Separation**: `OptionalJwtAuthGuard` on `CartController` cleanly supports both authenticated `Bearer` users and `x-guest-session` guests; `AuthService` implements `bcrypt` (12 rounds), refresh token rotation with token-family reuse detection, and TOTP 2FA.
- **Database Integrity Foundations**: Integer `paise` for all monetary columns, `OrderItem` historical snapshots, `chk_inventory_non_negative` PostgreSQL `CHECK` constraint, and `idx_products_fulltext` GIN index.

### Architectural Weaknesses Observed in Code
- **Synchronous Side Effects**: `NotificationsService` uses `nodemailer` directly instead of enqueuing onto BullMQ `email-queue`.
- **No Transactional Outbox**: State mutations (`Order`, `Payment`, `ReturnRequest`) cannot atomically guarantee downstream notification or fulfillment dispatch.
- **No Request Correlation IDs or Structured JSON Logging**: Uses default NestJS `Logger` instead of structured `pino` JSON logs with `x-request-id` correlation.
- **Single-Location Inventory**: `Inventory.variantId` is `@unique`, preventing multi-warehouse stock allocation without schema extension.

---

## 3. Current Technology Stack

| Component | Current Implementation (Verified) | Assessment |
|---|---|---|
| **Runtime & Language** | Node.js v22, TypeScript `5.9.3` (strict base) | **Retain** |
| **Backend Framework** | NestJS `10.4.x` (Express adapter) | **Retain** |
| **Database & ORM** | PostgreSQL `18` (local) / `16-alpine` (Docker), Prisma `5.22.0` | **Retain** (add PgBouncer in prod) |
| **Cache & Queues** | `ioredis` `5.4.1` (with in-memory dev fallback), `bullmq` `5.28.0` | **Retain** (require Redis in prod) |
| **Auth & Security** | `passport-jwt`, `bcrypt`, `speakeasy`, `helmet`, `@nestjs/throttler` | **Retain** (add `PermissionsGuard`, `@nestjs/throttler` Redis storage) |
| **Payments** | `razorpay` `2.9.5` (`stripe` `17.4.0` in `package.json` is unused) | **Retain Razorpay**, remove unused `stripe` |
| **Media & Email** | `sharp`, `nodemailer` (AWS SDK not yet installed for S3 presign) | **Add** `@aws-sdk/client-s3` & `@aws-sdk/s3-request-presigner` |
| **Logging & Monitoring** | `pino` installed but unused; `SENTRY_DSN` in config but `@sentry/node` not wired | **Wire** `nestjs-pino` / `pino` + `@sentry/node` |
| **Testing** | Jest `29.7`, Supertest `7.x`, k6 (`scripts/load-test.js`) | **Retain & Expand** |

---

## 4. Existing Backend Module Inventory

| Module | Status | Key Observation |
|---|---|---|
| `auth` | **Implemented** | Register, login, refresh rotation + family reuse detection, OTP, password reset, admin login + TOTP 2FA. |
| `users` | **Implemented** | Profile, Address CRUD, `AdminCustomersController`. |
| `roles` / `admin` / `audit` | **Partially Implemented** | Role CRUD + Staff + Audit logs work; `PermissionsGuard` (`resource:action`) not yet enforced. |
| `categories` / `attributes` / `collections` | **Implemented** | 3-level category tree, Redis cache, dynamic attributes/swatches, collections. |
| `products` / `variants` | **Implemented** | Public filter/sort (`newest`, `popular`, `price_asc`, `price_desc`), slug detail, variant + inventory creation. |
| `inventory` | **Partially Implemented** | `FOR UPDATE` reservation + `@Cron` expiry exist; expiry doesn't cancel `PENDING_PAYMENT` orders; single-warehouse only. |
| `pricing` | **Partially Implemented** | Scheduled `PriceRule` resolution exists; no GST/tax engine yet. |
| `offers` / `coupons` | **Partially Implemented** | Percentage/Fixed/B2G1 + coupon rules exist; `coupon.usageCount` lacks atomic `usageLimit` guard & cancel rollback. |
| `cart` | **Implemented** | Guest + User cart, merge on login, coupon apply, server-side totals. |
| `checkout` | **Partially Implemented** | Missing `Idempotency-Key`; Razorpay order created outside DB tx. |
| `orders` | **Partially Implemented** | Lifecycle + `deliveredAt` + timeline + cancel exist; missing strict state-machine transition guard & partial cancel. |
| `payments` | **Partially Implemented** | Verify + webhook + `processRefund()` exist; missing `timingSafeEqual`, webhook event deduplication table, and settlement ledger. |
| `shipping` | **Partially Implemented** | Pincode regex check + mock AWB; Shiprocket auth/order/AWB/webhook sync not integrated yet. |
| `returns` | **Partially Implemented** | Return request + 7-day window + inventory restore exist; missing pickup, QC inspection, exchange order creation, auto-refund trigger. |
| `reviews` / `wishlist` / `search` / `cms` / `analytics` | **Partially Implemented** | Core CRUD works; `search` uses `ILIKE` instead of `idx_products_fulltext` `tsvector`; `analytics` lacks date-range/cohort reports. |
| `notifications` / `media` | **Partially Implemented** | Direct `nodemailer` (not BullMQ); `MediaService` returns URL metadata without real S3 presigned PUT URLs. |

---

## 5. Existing Database Assessment

- **Strengths**: 36 normalized models in `apps/backend/prisma/schema.prisma`, UUID PKs, soft deletes (`deletedAt`) on `User`, `Category`, `Product`, `Collection`, integer `paise` currency, `OrderItem` historical snapshots, `chk_inventory_non_negative` constraint, `idx_products_fulltext` GIN index.
- **Gaps Identified**:
  1. **No `IdempotencyRecord` table** for checkout/payment API deduplication.
  2. **No `ProcessedWebhookEvent` table** (`UNIQUE(provider, eventId)`) for Razorpay/Shiprocket webhook deduplication.
  3. **No `OutboxEvent` table** for reliable Transactional Outbox event publishing to BullMQ.
  4. **No `FinancialLedger` / `TaxDetail`** on `Order`/`OrderItem` (HSN, CGST, SGST, IGST, invoice number).
  5. **Single-warehouse `Inventory`** (`variantId @unique`) prevents multi-location fulfillment tracking.
  6. **Missing Composite Indexes**: `orders(userId, createdAt DESC)`, `orders(status, createdAt DESC)`, `inventory_reservations(orderId, status)`.

---

## 6. Existing Business-Flow Assessment (Traced in Code)

- **Checkout (`CheckoutService.placeOrder`)**: Validates cart & addresses → runs `$transaction` (creates `Order` + `OrderItem`s + `OrderTimeline`, calls `InventoryService.reserveStockInTx` with `FOR UPDATE` sorted by `variantId`, increments `coupon.usageCount`, clears cart) → *after* commit, calls `payments.createRazorpayOrder()` and `prisma.payment.create()`. **Risk**: Razorpay API failure leaves an unpayable `PENDING_PAYMENT` order holding reserved stock for 15 minutes; client retry creates a second order.
- **Payment Webhook (`PaymentsService.handleRazorpayWebhook`)**: Verifies HMAC using `!==` → checks `payment.status !== 'CAPTURED'` → runs `$transaction` updating `Payment`, `Order`, `OrderTimeline`, and calling `fulfillOrderReservationsInTx()`. **Risk**: No `ProcessedWebhookEvent` unique constraint; `refund.*` events ignored.
- **Reservation Expiry (`InventoryService.expireStaleReservations`)**: Every minute, queries up to 100 expired `ACTIVE` reservations → releases `quantityReserved` → marks `EXPIRED`. **Risk**: Parent `Order` remains `PENDING_PAYMENT` forever.

---

## 7. Industry Research & Architectural References

Studying publicly documented engineering practices from **Flipkart**, **Myntra**, **Amazon**, **Shopify**, and **Stripe** highlights four patterns directly applicable to AV Atelier's single-brand model:

1. **Read/Write Path Separation (Flipkart / Myntra Pattern)**:
   - *Problem*: High read traffic on PDPs and catalog during drops must not contend with checkout row locks.
   - *Adaptation*: Cache catalog/CMS/pricing reads in Redis (`products:list:*`, `products:{slug}`, `cms:homepage`), while keeping inventory reservations and order writes strictly on PostgreSQL `FOR UPDATE` transactions.
   - *Needed*: Immediately (Redis cache-aside) → Read Replica at >50k DAU.
2. **Timed Soft Reservations + Explicit State Machine (Myntra / Flipkart OMS Pattern)**:
   - *Problem*: Abandoned online payments lock stock or leave zombie `PENDING_PAYMENT` orders.
   - *Adaptation*: 15-minute `InventoryReservation` TTL coupled with atomic expiry that transitions `Order` → `PAYMENT_FAILED` and releases coupon usage.
   - *Needed*: Immediately (Phase 1).
3. **Transactional Outbox + Idempotent Webhook Ingestion (Shopify / Stripe Pattern)**:
   - *Problem*: Dual-write failures between PostgreSQL commits and BullMQ/email/Shiprocket side effects; at-least-once webhook retries causing duplicate processing.
   - *Adaptation*: Insert `OutboxEvent` inside the same `$transaction` as `Order`/`Payment` mutations; deduplicate inbound webhooks via `ProcessedWebhookEvent` `UNIQUE(provider, eventId)` and `crypto.timingSafeEqual`.
   - *Needed*: Immediately for reliability (Phase 2–3).
4. **PostgreSQL Full-Text Search vs. Dedicated Search Engine**:
   - *Decision*: Use PostgreSQL `tsvector` + `pg_trgm` (`idx_products_fulltext` already created) for catalogs up to ~50,000 SKUs; introduce **Meilisearch** or **Typesense** only when typo-tolerant faceted search across >50k SKUs or >500 search req/s is measured.

---

## 8. Identified Gaps & Risks Summary

| Severity | Gap / Risk | Location |
|---|---|---|
| **Critical** | Checkout lacks `Idempotency-Key` & creates Razorpay order outside DB tx | `checkout.service.ts` |
| **Critical** | Reservation expiry doesn't mark `PENDING_PAYMENT` orders as `PAYMENT_FAILED` | `inventory.service.ts` |
| **Critical** | Webhook lacks `timingSafeEqual` & `ProcessedWebhookEvent` deduplication | `payments.service.ts` |
| **Critical** | Inline TS `@Body()` types bypass `class-validator` `ValidationPipe` | Multiple controllers |
| **High** | No Transactional Outbox / BullMQ dispatch to `apps/worker` | `notifications`, `orders`, `payments` |
| **High** | No GST tax engine (`CGST`/`SGST`/`IGST`) or PDF invoice generation | `pricing`, `orders` |
| **High** | Shiprocket integration is mocked (`AWB${Date.now()}`) | `shipping.service.ts` |
| **High** | `PermissionsGuard` not enforced; `coupon.usageCount` not atomic/rolled back | `roles`, `coupons`, `orders` |
| **Medium** | Search uses `ILIKE` instead of `tsvector`; no `S3` presigner; no `pino` correlation IDs | `search`, `media`, `core/logger` |
| **Medium** | Single-warehouse `Inventory` model (`variantId @unique`) | `schema.prisma` |

---

## 9. Proposed Target Backend Architecture

**Retain the NestJS Modular Monolith**, evolved into an **Event-Driven Modular Monolith** with:
1. **API Gateway Layer (`core/`)**: Request Correlation ID middleware (`x-request-id`), `pino` structured JSON logging, `@sentry/node` error capture, Redis-backed `@nestjs/throttler`, `PermissionsGuard`, strict `class-validator` DTOs on 100% of endpoints.
2. **Transactional Core (`modules/`)**:
   - `CheckoutService` + `IdempotencyService` + `OutboxService`
   - `OrderStateMachine` (enforcing valid transitions)
   - `GstTaxService` (intra-state CGST+SGST vs. inter-state IGST)
   - `PaymentsService` (Razorpay + `ProcessedWebhookEvent` + `FinancialLedger`)
   - `InventoryService` (multi-warehouse ready + atomic reservation + order-sync expiry)
3. **Async Worker Layer (`apps/worker`)**: Consumes BullMQ queues (`email-queue`, `outbox-queue`, `invoice-queue`, `shipping-queue`, `reconciliation-queue`) with exponential backoff retries and Dead-Letter Queue (DLQ) alerting.

---

## 10. Module Responsibility & Dependency Matrix

| Module | Owns | Depends On |
|---|---|---|
| `auth` / `users` / `roles` / `admin` | Identity, JWT/refresh, OTP, addresses, RBAC permissions, 2FA | `core/database`, `core/redis`, `audit`, `outbox` |
| `categories` / `attributes` / `products` / `variants` / `collections` | Catalog PIM, dynamic attributes, SKUs, media | `core/database`, `core/redis`, `audit` |
| `inventory` | Stock on-hand/reserved/damaged, `FOR UPDATE` reservations, movements | `core/database`, `outbox`, `audit` |
| `pricing` / `offers` / `coupons` | Scheduled prices, discounts, GST calculation | `core/database`, `core/redis` |
| `cart` / `checkout` | Guest/user carts, checkout validation, idempotent order creation | `pricing`, `offers`, `coupons`, `inventory`, `payments`, `outbox` |
| `orders` | OMS state machine, timeline, partial/full cancel, PDF invoices | `inventory`, `coupons`, `payments`, `outbox`, `audit` |
| `payments` | Razorpay orders, HMAC webhooks, deduplication, refunds, ledger | `inventory`, `outbox` |
| `shipping` | Shiprocket API, AWB, label, tracking webhooks, RTO | `orders`, `outbox` |
| `returns` | Return/exchange eligibility, pickup, QC, restock, refund trigger | `orders`, `inventory`, `payments`, `outbox` |

---

## 11. Complete Database Design Recommendations

1. **Add `IdempotencyRecord`**: `(id, key @unique, userId, requestHash, responseBody Json, statusCode, expiresAt)`.
2. **Add `ProcessedWebhookEvent`**: `(id, provider, eventId, eventType, payload Json, processedAt)` with `@@unique([provider, eventId])`.
3. **Add `OutboxEvent`**: `(id, aggregateType, aggregateId, eventType, payload Json, status PENDING|DISPATCHED|FAILED, retryCount, nextRetryAt, createdAt)`.
4. **Add `FinancialTransaction`**: Immutable append-only ledger `(id, orderId, paymentId?, refundId?, type CAPTURE|REFUND|COD_SETTLEMENT, amountPaise, currency, metadata Json, createdAt)`.
5. **Add GST & Invoice Fields**: `Product.hsnCode`, `Order.invoiceNumber @unique`, `Order.taxBreakdown Json` (CGST/SGST/IGST), `OrderItem.taxPaise`.
6. **Multi-Warehouse Readiness (Phase 5+)**: Introduce `Warehouse` `(id, code, name, pincode, state, isActive)` and `WarehouseInventory` `(warehouseId, variantId, quantityOnHand, quantityReserved, quantityAvailable)`, keeping `Inventory` as the aggregated view or migrating cleanly.
7. **Composite Indexes**: `@@index([userId, createdAt(sort: Desc)])` and `@@index([status, createdAt(sort: Desc)])` on `Order`; `@@index([orderId, status])` on `InventoryReservation`.

---

## 12. ERD & Data-Flow Diagrams (Mermaid)

```mermaid
erDiagram
    User ||--o{ Address : has
    User ||--o| Cart : owns
    User ||--o{ Order : places
    Category ||--o{ Product : contains
    Product ||--o{ ProductVariant : has
    ProductVariant ||--|| Inventory : tracks
    Inventory ||--o{ StockMovement : logs
    Inventory ||--o{ InventoryReservation : holds
    Order ||--|{ OrderItem : snapshots
    Order ||--o| Payment : settles
    Payment ||--o{ Refund : issues
    Order ||--o{ Shipment : dispatches
    Order ||--o{ ReturnRequest : initiates
    Order ||--o{ OutboxEvent : emits
```

```mermaid
flowchart LR
    Client["Storefront / Client"] -->|"Idempotency-Key + POST /checkout/place-order"| Checkout["CheckoutService"]
    Checkout -->|"1. Tx: Order + FOR UPDATE Reserve + OutboxEvent"| PG[("PostgreSQL")]
    Checkout -->|"2. Create Razorpay Order (or COD Confirm)"| RZP["Razorpay API"]
    RZP -->|"3. POST /webhooks/razorpay (rawBody + HMAC)"| WH["WebhooksController"]
    WH -->|"4. Tx: ProcessedWebhookEvent + Capture + Fulfill + Outbox"| PG
    Worker["BullMQ Worker"] -->|"5. Poll/Consume Outbox"| PG
    Worker -->|"6. Email / Invoice / Shiprocket"| Ext["External Services"]
```

---

## 13. API Architecture & Endpoint Recommendations

- Enforce `class-validator` DTOs on **every** controller (`CheckoutDto`, `AddCartItemDto`, `CreateVariantDto`, `CreateOfferDto`, `CreateCouponDto`, `CreateCmsSectionDto`, `CreateReturnDto`, `CreateShipmentDto`).
- Add `Idempotency-Key` header support on `POST /v1/checkout/place-order` and `POST /v1/admin/orders/:id/refund`.
- Add `GET /v1/orders/:orderNumber/invoice` (PDF download).
- Add `POST /v1/webhooks/shiprocket` for automated courier tracking & RTO status sync.
- Add `GET /v1/health/live` and `GET /v1/health/ready` (checking PostgreSQL + Redis).

---

## 14. Complete Order Lifecycle (OMS State Machine)

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: Online Checkout
    [*] --> CONFIRMED: COD Checkout
    PENDING_PAYMENT --> CONFIRMED: Payment Captured / Webhook
    PENDING_PAYMENT --> PAYMENT_FAILED: Payment Failed / 15m Expiry
    CONFIRMED --> PROCESSING: Pick & Pack Started
    CONFIRMED --> CANCELLED: Customer / Admin Cancel
    PROCESSING --> SHIPPED: AWB Generated / Dispatched
    PROCESSING --> CANCELLED: Pre-dispatch Cancel
    SHIPPED --> OUT_FOR_DELIVERY: Courier Out for Delivery
    OUT_FOR_DELIVERY --> DELIVERED: Delivery Confirmed (sets deliveredAt)
    OUT_FOR_DELIVERY --> CANCELLED: RTO / Failed Delivery
    DELIVERED --> RETURN_REQUESTED: Within Return Window
    RETURN_REQUESTED --> RETURNED: QC Passed & Refunded
```

Every transition must validate against an explicit `ALLOWED_ORDER_TRANSITIONS` map in `OrdersService` and append an `OrderTimeline` + `AuditLog` entry.

---

## 15. Inventory Lifecycle

1. **Available**: `quantityAvailable = quantityOnHand - quantityReserved` (enforced `>= 0` by `chk_inventory_non_negative`).
2. **Soft Reserve (Checkout)**: `SELECT ... FOR UPDATE` sorted by `variantId` → `quantityReserved += qty`, `InventoryReservation(ACTIVE, expiresAt = +15m)`, `StockMovement(RESERVED)`.
3. **Fulfill (Payment Captured / COD)**: `quantityOnHand -= qty`, `quantityReserved -= qty`, `quantitySold += qty`, `InventoryReservation(FULFILLED)`, `StockMovement(OUT)`.
4. **Release (Cancel / Payment Failed / 15m Expiry)**: `quantityReserved -= qty`, `InventoryReservation(RELEASED|EXPIRED)`, `StockMovement(RELEASED)`. On expiry, also mark `PENDING_PAYMENT` order as `PAYMENT_FAILED` and release coupon usage.
5. **Return Restock**: On QC-approved return, `quantityOnHand += qty`, `quantityReturned += qty`, `StockMovement(RETURNED)`.

---

## 16. Payment & Refund Lifecycle

- **Outbound**: Pass `orderNumber` + `Idempotency-Key`; handle Razorpay timeouts cleanly; never leave `Order` without `Payment` (rollback reservation or trigger async payment-init retry).
- **Inbound Webhooks**: Verify `req.rawBody` via `crypto.timingSafeEqual`; insert `ProcessedWebhookEvent(provider, eventId)` inside `$transaction` (catch `P2002` duplicate and return `200 OK`); handle `payment.captured`, `payment.failed`, `refund.processed`.
- **Refunds & Ledger**: `PaymentsService.processRefund()` supports full & partial refunds, records `Refund` + immutable `FinancialTransaction`, and updates `PaymentStatus` & `Order.paymentStatus`.
- **Reconciliation Job**: Nightly BullMQ cron reconciling `PENDING_PAYMENT` orders > 30m old against Razorpay `orders.fetchPayments()` API.

---

## 17. Shipping & Fulfillment Lifecycle

- Replace mock `AWB${Date.now()}` in `ShippingService` with **Shiprocket REST API** client (cached JWT auth token in Redis, pincode serviceability `/courier/serviceability`, create order `/orders/create/adhoc`, assign AWB, generate label PDF).
- Add `POST /v1/webhooks/shiprocket` (token-verified) to sync `PICKED_UP`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED` (sets `Order.deliveredAt`), and `RTO` (restores inventory on RTO receipt).

---

## 18. Returns & Exchange Lifecycle

1. Customer submits return/exchange within `RETURN_WINDOW_DAYS` anchored to `Order.deliveredAt`.
2. Admin reviews → `APPROVED` (triggers Shiprocket reverse pickup) or `REJECTED`.
3. Warehouse receives & logs QC inspection → `RECEIVED` (restores sellable stock or marks `DAMAGED`).
4. For `RETURN` on prepaid orders → automatically invokes `PaymentsService.processRefund()` → `REFUNDED`. For `EXCHANGE` → generates linked replacement `Order` (`totalPaise = 0`) and reserves replacement variant stock.

---

## 19. Security Architecture

- **OWASP API Top 10 Mitigations**:
  - **Broken Object Level Authorization**: All customer endpoints scope queries by `userId: user.id`; enforce `PermissionsGuard` (`@RequirePermission('orders', 'refund')`) on Admin routes.
  - **Auth & Rate Limiting**: Configure `@nestjs/throttler` with Redis storage for multi-instance rate limiting; enforce TOTP 2FA for `SUPER_ADMIN` / financial roles.
  - **Webhook Security**: `crypto.timingSafeEqual` on `req.rawBody` + `ProcessedWebhookEvent` deduplication.
  - **File Upload Security**: Real `@aws-sdk/s3-request-presigner` presigned `PUT` URLs with strict `Content-Type` (`image/jpeg`, `image/png`, `image/webp`) and `Content-Length <= 10MB` conditions.
  - **Secrets & Dependencies**: Remove unused `stripe` package; run `pnpm audit` in CI; never log PII or secrets.

---

## 20. Scalability & Performance Strategy (10–20 Lakh User Target)

### Realistic Capacity Modeling (Design Targets, Not Claimed Benchmarks)
- **Registered Users**: 10–20 lakh (1–2M)
- **Daily Active Users (DAU)**: ~50k–150k
- **Normal Traffic**: 200–600 req/s (90% read, 10% write)
- **Peak Drop / Sale Traffic**: 2,000–5,000 req/s browse; 50–200 concurrent checkouts/s
- **Latency Targets**: Read API p95 `< 100ms` (cached) / `< 200ms` (DB); Checkout p95 `< 400ms`; Error rate `< 0.1%`.

### Bottlenecks & Mitigations
1. **DB Connection Exhaustion**: Put **PgBouncer** (transaction pooling) in front of PostgreSQL RDS; cap Prisma `connection_limit` per NestJS pod.
2. **Hot-SKU Row Lock Contention**: Keep checkout `$transaction` strictly under `50ms` by moving Razorpay HTTP calls and email/outbox dispatches outside lock scope where safe, or pre-checking Redis stock gate before `FOR UPDATE`.
3. **Catalog Read Load**: Cache `products:list:*`, `products:{slug}`, `categories:tree`, `cms:homepage` in Redis with explicit invalidation; add PostgreSQL Read Replica for `analytics` queries at >50k DAU.
4. **Full-Text Search**: Switch `SearchService` from `ILIKE` to PostgreSQL `websearch_to_tsquery` using `idx_products_fulltext` + `pg_trgm` similarity.

---

## 21. Caching & Queue Architecture

- **Redis Usage**:
  - Catalog/CMS cache (TTL 1–10 min, invalidated on write).
  - Rate-limiter counters (`@nestjs/throttler` Redis store).
  - Shiprocket auth token cache (TTL 9 days).
  - **Never** cache authoritative inventory counts on the checkout write path.
- **BullMQ Queues (`apps/worker`)**:
  - `outbox-queue`: Dispatches `OutboxEvent` rows to target handlers.
  - `email-queue`: Order confirmation, OTP, shipping, refund emails (3 retries, exponential backoff).
  - `invoice-queue`: Async PDF GST invoice generation.
  - `reconciliation-queue`: Nightly Razorpay & Shiprocket status sync.

---

## 22. Data Retention & Backup Strategy

- **Financial & Order Records**: Retain `Order`, `OrderItem`, `Payment`, `Refund`, `FinancialTransaction`, and `AuditLog` for **8 years** (Indian tax/GST compliance); never hard-delete.
- **Transient Data**: Purge expired `InventoryReservation` (>30 days), `RefreshToken` (revoked/expired >30 days), `OtpRecord` (>7 days), and `ProcessedWebhookEvent` (>90 days) via scheduled cleanup job.
- **Backups**: Automated daily AWS RDS snapshots (7–30 day retention) + Point-in-Time Recovery (PITR) + monthly restore drill.

---

## 23. Testing & Quality Assurance Strategy

- **Unit Tests (Jest)**: Cover `OrderStateMachine`, `GstTaxService`, `PricingService`, `OffersService`, `CouponsService`, `CartService`, `CheckoutService`, `PaymentsService`, `ReturnsService`.
- **Integration / Concurrency Tests (Supertest + PostgreSQL)**:
  - **Oversell Race Test**: Fire `Promise.all` of 20 concurrent `placeOrder` calls against a SKU with `stock = 5` → verify **exactly 5 succeed, 15 fail with `INSUFFICIENT_STOCK`, and `quantityAvailable === 0`**.
  - **Webhook Idempotency Test**: Replay the same `payment.captured` payload concurrently → verify only 1 fulfillment and `200 OK`.
  - **Checkout Idempotency Test**: Replay `POST /checkout/place-order` with same `Idempotency-Key` → verify same order returned.
- **Load/Stress/Spike Tests (`k6`)**: Expand `scripts/load-test.js` with browse, cart, and checkout scenarios; measure actual p95 latency and error rates before claiming concurrency capacity.

---

## 24. Infrastructure & Deployment Architecture

- **Containerization**: Multi-stage Dockerfiles in `infrastructure/docker/` (non-root user, healthchecks).
- **Production Topology (AWS `ap-south-1` Mumbai)**:
  - CloudFront CDN + WAF → Application Load Balancer → ECS Fargate / EC2 Auto Scaling (`apps/backend` stateless pods + `apps/worker` pods).
  - Private VPC: RDS PostgreSQL (Multi-AZ) + PgBouncer, ElastiCache Redis (Cluster/Replication), S3 Media Bucket (private, OAC to CloudFront).
- **Graceful Shutdown**: Enable `app.enableShutdownHooks()` in `main.ts` so in-flight HTTP requests and BullMQ jobs drain cleanly on deploy.

---

## 25. Monitoring & Observability Strategy

- **Structured Logging**: `pino` JSON logs with `requestId` (`x-request-id`), `userId`, `route`, `durationMs`, and `errorCode`.
- **Error Tracking**: `@sentry/node` in `GlobalExceptionFilter` & `apps/worker` for 5xx exceptions and failed jobs.
- **Health Checks**: `/v1/health/live` (process up) and `/v1/health/ready` (PostgreSQL + Redis ping).
- **Metrics & Alerts**: Track p95 latency, 5xx rate (`> 1%`), DB pool saturation (`> 80%`), BullMQ DLQ depth (`> 0`), and inventory `CHECK` violations (`> 0`).

---

## 26. Cost & Infrastructure Considerations

- **Stage 1 (Launch – 50k users)**: Single RDS `db.t4g.small`, single ElastiCache `cache.t4g.micro`, 2× small backend containers, S3 + CloudFront (~₹8k–₹15k/month).
- **Stage 2 (Growth – 5L+ users)**: RDS Multi-AZ `db.m6g.large` + PgBouncer + 1 Read Replica, Redis replication group, ECS autoscaling (2–6 tasks), Sentry + CloudWatch (~₹40k–₹80k/month).
- **Stage 3 (10–20L users)**: Dedicated search (Meilisearch/OpenSearch) if >50k SKUs, multi-warehouse inventory, read-replica scaling.

---

## 27. Migration & Backward Compatibility Strategy

- All database changes are **additive** (`IdempotencyRecord`, `ProcessedWebhookEvent`, `OutboxEvent`, `FinancialTransaction`, `Order.invoiceNumber`, `Order.taxBreakdown`, `Product.hsnCode`) with nullable defaults for existing rows.
- Existing `/v1/*` API contracts and `{ success, data, meta }` envelopes remain 100% backward-compatible for `apps/storefront` and `apps/admin`.

---

## 28. Implementation Roadmap, 29. Dependencies & 30. Acceptance Criteria

### Phase 1: Critical Transactional, Concurrency & Validation Correctness
- **Objective**: Eliminate overselling, duplicate orders, zombie `PENDING_PAYMENT` orders, webhook replay/timing bugs, and unvalidated DTOs.
- **Current Status**: `FOR UPDATE` reservation exists; lacks idempotency, order-expiry sync, webhook dedup, and DTO classes.
- **Files/Modules**: `checkout`, `inventory`, `payments`, `coupons`, `orders`, `variants`, `offers`, `cms`, `returns`, `shipping`, `prisma/schema.prisma`.
- **DB Changes**: Add `IdempotencyRecord` and `ProcessedWebhookEvent` tables + composite indexes on `Order` and `InventoryReservation`.
- **API Changes**: Optional `Idempotency-Key` header on `POST /v1/checkout/place-order`.
- **Dependencies**: None (Foundation).
- **Tasks**:
  1. Replace all inline `@Body()` types with `class-validator` DTOs.
  2. Implement `IdempotencyRecord` in `CheckoutService.placeOrder` and move payment-init failure rollback cleanly.
  3. Update `InventoryService.expireStaleReservations()` to transition expired `PENDING_PAYMENT` orders → `PAYMENT_FAILED` and release `CouponUsage`.
  4. Enforce atomic `coupon.usageCount < usageLimit` check and rollback on cancel.
  5. Update `PaymentsService.handleRazorpayWebhook` to use `crypto.timingSafeEqual` + `ProcessedWebhookEvent` `UNIQUE(provider, eventId)`.
  6. Enforce `ALLOWED_ORDER_TRANSITIONS` state machine in `OrdersService`.
- **Test Cases**: 20-way concurrent checkout oversell test; duplicate `Idempotency-Key` test; duplicate webhook replay test; reservation expiry order-cancel test.
- **Acceptance Criteria**: 0 oversells under 20 concurrent requests; 0 duplicate orders/webhooks; `tsc --noEmit` & all Jest/Supertest tests pass.
- **Risks & Rollback**: Strict DTOs may reject undocumented fields from old clients — verify against Storefront/Admin payloads; migration is additive and reversible.

### Phase 2: Transactional Outbox, BullMQ Worker Integration & Observability
- **Objective**: Decouple side effects (emails, alerts, invoices) from HTTP transactions and add structured logging/Sentry/graceful shutdown.
- **Dependencies**: Phase 1.
- **Files/Modules**: `core/logger`, `core/health`, `modules/outbox`, `modules/notifications`, `apps/worker`.
- **DB Changes**: Add `OutboxEvent` table.
- **Tasks**: Create `OutboxModule` + worker poller/BullMQ producer; wire `apps/worker` for email, DLQ, and retries; add `pino` request-ID logging, `@sentry/node`, `/health/live` & `/health/ready`, `enableShutdownHooks()`.
- **Test Cases**: Outbox atomicity test, BullMQ retry/DLQ test, health endpoint tests.
- **Acceptance Criteria**: Order/payment emails dispatch reliably via `apps/worker` with correlation IDs in logs.

### Phase 3: GST Tax Engine, PDF Invoices, Financial Ledger & RBAC Permissions
- **Objective**: Indian GST compliance, immutable financial ledger, and granular `PermissionsGuard`.
- **Dependencies**: Phase 1.
- **Files/Modules**: `pricing`, `orders`, `payments`, `roles`, `core/guards/permissions.guard.ts`.
- **DB Changes**: Add `FinancialTransaction`, `Product.hsnCode`, `Order.invoiceNumber`, `Order.taxBreakdown`, `OrderItem.taxPaise`.
- **API Changes**: `GET /v1/orders/:orderNumber/invoice`.
- **Tasks**: Implement `GstTaxService` (CGST+SGST vs. IGST), PDF invoice generation, `FinancialTransaction` ledger writes on capture/refund, nightly Razorpay reconciliation cron, and `PermissionsGuard`.
- **Test Cases**: Intra-state vs. inter-state GST math tests, ledger balance tests, RBAC permission denial (403) tests.
- **Acceptance Criteria**: Every confirmed order has accurate GST breakdown, downloadable invoice, and ledger entry.

### Phase 4: Shiprocket Fulfillment, Returns QC & Exchange Workflow
- **Objective**: Replace mock shipping with real Shiprocket integration, automated tracking/RTO webhooks, and complete return QC + exchange orders.
- **Dependencies**: Phases 1–3.
- **Files/Modules**: `shipping`, `returns`, `payments`.
- **API Changes**: `POST /v1/webhooks/shiprocket`, exchange order creation in `ReturnsService`.
- **Tasks**: Implement Shiprocket client (auth cache, serviceability, order/AWB, label), webhook sync + RTO restock, return QC inspection + auto-refund + exchange order generation.
- **Test Cases**: Mocked Shiprocket API + webhook RTO restock test + exchange order stock reservation test.
- **Acceptance Criteria**: End-to-end shipment, tracking, RTO, return refund, and exchange work without manual DB edits.

### Phase 5: Search Optimization, S3 Media Presigner, Multi-Warehouse & Load Testing
- **Objective**: Upgrade search to PostgreSQL `tsvector` + `pg_trgm`, implement real AWS S3 presigned URLs, add Redis caching on product lists, prepare multi-warehouse inventory if needed, and run `k6` load/spike tests.
- **Dependencies**: Phases 1–4.
- **Files/Modules**: `search`, `media`, `products`, `inventory`, `scripts/load-test.js`.
- **Tasks**: Switch `SearchService` to `websearch_to_tsquery` + ranking; wire `@aws-sdk/s3-request-presigner` in `MediaService`; add Redis caching + invalidation on `ProductsService.listPublic`; remove unused `stripe`; execute `k6` browse + checkout load tests and document measured metrics.
- **Acceptance Criteria**: `k6` p95 < 200ms browse / < 500ms checkout with 0% oversells and 0% 5xx errors.

---

## 31. Production-Readiness Checklist

- [ ] All `POST`/`PUT`/`PATCH` endpoints use validated `class-validator` DTOs.
- [ ] `Idempotency-Key` enforced on checkout and refunds.
- [ ] `ProcessedWebhookEvent` + `timingSafeEqual` active on Razorpay & Shiprocket webhooks.
- [ ] `OutboxEvent` + BullMQ `apps/worker` running with DLQ monitoring.
- [ ] `Order` state machine + `expireStaleReservations` order-sync active.
- [ ] GST calculation, PDF invoices, and `FinancialTransaction` ledger verified.
- [ ] `PermissionsGuard` enforced on all Admin routes; 2FA enabled for Super Admin.
- [ ] Real AWS S3 presigner + CloudFront CDN configured; Redis cluster + PgBouncer active in prod.
- [ ] `pino` structured logs + `@sentry/node` + `/health/live` & `/health/ready` active.
- [ ] Unit, Supertest concurrency/webhook, and `k6` load tests executed and passing.
