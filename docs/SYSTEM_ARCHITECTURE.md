# System Architecture

## 1. Architecture Overview

The platform uses a **Modular Monolith** architecture — a single deployable NestJS application composed of well-defined, decoupled modules with clear boundaries and contracts. This provides the simplicity of a monolith during initial growth while enabling extraction to microservices if specific modules demand it.

```
┌─────────────────────────────────────────────────────┐
│                   CloudFront CDN                    │
│              (Static assets + Media)                │
└──────────┬──────────────────────────┬───────────────┘
           │                          │
┌──────────▼──────────┐  ┌───────────▼───────────────┐
│   Storefront (SSR)  │  │   Admin Panel (SSR)        │
│   Next.js 15        │  │   Next.js 15               │
│   Port 3000         │  │   Port 3001                │
└──────────┬──────────┘  └───────────┬───────────────┘
           │                          │
           └──────────────┬───────────┘
                          │ HTTPS REST API
                ┌─────────▼──────────┐
                │   NestJS Backend   │
                │   (Modular Mono)   │
                │   Port 4000        │
                └─────┬──────┬───────┘
                      │      │
           ┌──────────┘      └────────────┐
           │                              │
  ┌────────▼──────┐              ┌────────▼──────┐
  │  PostgreSQL   │              │   Redis 7     │
  │  (Primary DB) │              │  (Cache+Jobs) │
  └───────────────┘              └───────────────┘
                                          │
                                 ┌────────▼──────┐
                                 │  BullMQ       │
                                 │  Worker App   │
                                 └───────────────┘
```

## 2. Backend Module Structure (NestJS Modular Monolith)

```
backend/src/
├── main.ts
├── app.module.ts
│
├── core/                        # Cross-cutting infrastructure
│   ├── config/                  # ConfigModule, env validation
│   ├── database/                # PrismaModule, PrismaService
│   ├── redis/                   # RedisModule, RedisService
│   ├── logger/                  # PinoLogger setup
│   ├── guards/                  # JwtAuthGuard, RolesGuard, PermissionsGuard
│   ├── decorators/              # @CurrentUser, @Roles, @Permissions
│   ├── interceptors/            # ResponseTransformInterceptor, LoggingInterceptor
│   ├── filters/                 # GlobalExceptionFilter
│   ├── pipes/                   # ValidationPipe config
│   └── health/                  # HealthController (/health)
│
├── modules/
│   ├── auth/                    # Authentication & sessions
│   ├── users/                   # Customer accounts & addresses
│   ├── admin/                   # Admin accounts & 2FA
│   ├── roles/                   # Roles & permissions (RBAC)
│   ├── categories/              # Hierarchical category tree
│   ├── attributes/              # Product attributes & values
│   ├── products/                # Product CRUD & media
│   ├── variants/                # Product variants & SKUs
│   ├── inventory/               # Stock management & reservations
│   ├── pricing/                 # Price rules & scheduled pricing
│   ├── collections/             # Product collections
│   ├── offers/                  # Product & category offers
│   ├── coupons/                 # Coupon codes
│   ├── cart/                    # Shopping cart
│   ├── checkout/                # Checkout flow
│   ├── orders/                  # Order management
│   ├── payments/                # Razorpay integration
│   ├── shipping/                # Shiprocket integration
│   ├── returns/                 # Returns & exchanges
│   ├── reviews/                 # Product reviews & ratings
│   ├── wishlist/                # Customer wishlists
│   ├── search/                  # Full-text search
│   ├── cms/                     # Homepage sections & banners
│   ├── notifications/           # Email, SMS, push notifications
│   ├── analytics/               # Reporting & KPIs
│   ├── media/                   # S3 file upload management
│   └── audit/                   # Audit log recording
│
└── shared/
    ├── dto/                     # Shared DTOs
    ├── types/                   # Shared TypeScript types
    ├── utils/                   # Pure utility functions
    └── constants/               # App-wide constants
```

## 3. Frontend Architecture

### Storefront (Next.js 15)
- **App Router** with server and client components
- **RSC (React Server Components)** for catalog pages (SSR for SEO)
- **ISR** for product pages (revalidate on update via on-demand revalidation)
- **Client components** for cart, wishlist, checkout interactions
- **TanStack Query** for client-side data fetching and caching
- **Zustand** for client UI state (cart count, toast, modal state)
- **Framer Motion** for page transitions and micro-animations

### Admin (Next.js 15)
- **App Router**, all pages are **client-side rendered** (admin does not need SEO)
- **TanStack Query** for all data fetching with optimistic updates
- **React Hook Form + Zod** for all forms
- Authentication: session-based JWT stored in httpOnly cookie

## 4. Data Flow — Critical Paths

### Checkout Flow (Atomic)
```
Client → POST /checkout/validate
         ↓
Backend → Validate cart items exist & are active
         ↓
         → Check inventory (SELECT FOR UPDATE per variant)
         ↓
         → Apply offers & coupons (server-side)
         ↓
         → Calculate final price
         ↓
         → Reserve inventory (UPDATE inventory SET reserved += qty)
         ↓
         → Create order record (status: PENDING_PAYMENT)
         ↓
         → Create Razorpay order
         ↓ (all in one DB transaction)
Client ← Razorpay order_id + amount
         ↓
Client → Razorpay payment page
         ↓
Razorpay → POST /webhooks/razorpay (payment.captured / payment.failed)
         ↓
Backend → Verify webhook signature (HMAC-SHA256)
         ↓
         → If success: Order status → CONFIRMED, deduct from inventory
         ↓
         → If failure: Release inventory reservation, Order → PAYMENT_FAILED
         ↓
         → Send confirmation email (queued via BullMQ)
```

## 5. Caching Strategy

| Data | Cache | TTL | Invalidation |
|---|---|---|---|
| Homepage sections | Redis | 5 min | On admin save |
| Category tree | Redis | 10 min | On category change |
| Product detail | Redis | 2 min | On product update |
| Product list pages | Redis (per query hash) | 1 min | On catalog change |
| User session data | Redis | 7 days | On logout |
| Inventory counts | No cache (always fresh) | — | — |
| Cart | Redis | 30 min TTL from last update | On cart change |
| Offer calculations | Redis | 5 min | On offer change |

## 6. Queue Architecture (BullMQ)

| Queue | Jobs | Priority |
|---|---|---|
| email-queue | Order confirmation, shipping update, OTP | High |
| sms-queue | OTP, delivery update | High |
| notification-queue | Back-in-stock alerts, low-stock admin alerts | Normal |
| inventory-queue | Reservation expiry, stock reconciliation | Normal |
| analytics-queue | Sales event recording | Low |
| media-queue | Image resizing, thumbnail generation | Low |

## 7. Security Architecture
- JWT access tokens: 15 min, signed with RSA-256
- Refresh tokens: 7 days, stored httpOnly Secure SameSite=Strict cookie
- Admin 2FA: TOTP (speakeasy library)
- Rate limiting: `@nestjs/throttler` per-route configuration
- Helmet.js for security headers
- Input sanitization: class-validator + class-transformer
- SQL injection: Prisma parameterized queries (no raw SQL without parameterization)
- File uploads: validate MIME type, file size limit, scan on S3
- Webhook verification: HMAC-SHA256 signature check for all webhooks
- Secrets: AWS Secrets Manager in production, `.env` files locally (not committed)
