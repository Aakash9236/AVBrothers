# AV Brothers — NestJS Backend API (`apps/backend`)

Independent NestJS 10 modular-monolith REST API + Prisma ORM + PostgreSQL.

## Folder Separation
- `src/core/` — Cross-cutting infrastructure (`config/`, `database/`, `redis/`, `guards/`, `decorators/`, `filters/`, `interceptors/`).
- `src/modules/` — Isolated business domains (`auth`, `users`, `roles`, `products`, `categories`, `variants`, `attributes`, `pricing`, `inventory`, `cart`, `checkout`, `orders`, `payments`, `shipping`, `returns`, `coupons`, `offers`, `reviews`, `wishlist`, `cms`, `media`, `notifications`, `outbox`, `analytics`, `audit`, `health`).
- `src/shared/` — Reusable utilities and cache-key constants.
- `prisma/` — `schema.prisma`, versioned `migrations/`, `seed.ts`, and `seed-catalog.ts`.

## Commands
```bash
pnpm --filter @av/backend dev        # http://localhost:4000/v1
pnpm --filter @av/backend type-check
pnpm --filter @av/backend build
cd apps/backend && npx jest
```
