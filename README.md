# AV Brothers — Enterprise Clothing E-Commerce Platform

A production-grade clothing e-commerce platform built as a cleanly separated **pnpm monorepo**. Each application lives in its own isolated folder under `apps/`, while shared design primitives, configuration, and contracts live in `packages/`.

## Code Separation & Folder Structure

| Folder | Role | Deployed To | Local Port |
| :--- | :--- | :--- | :--- |
| **`apps/storefront`** | Next.js 15 Customer Storefront | Vercel (`av-brothers`) | `3000` |
| **`apps/admin`** | Next.js 15 Admin Control Center | Vercel (`av-brothers-admin`) | `3001` |
| **`apps/backend`** | NestJS 10 REST API + Prisma ORM | Render (`av-brothers-backend`) | `4000` |
| **`apps/worker`** | BullMQ background job processor | Worker process | — |
| **`packages/ui`** | Shared `@av/ui` Design System (`AvLogo`, `SplashScreen`, `DataTable`, `Charts`) | Transpiled by apps | — |
| **`packages/config`** | Shared `@av/config` (`BRAND_CONFIG`) | Transpiled by apps | — |
| **`packages/shared-types`** | Shared TypeScript types | Transpiled by apps | — |
| **`packages/validation`** | Shared Zod schemas | Transpiled by apps | — |
| **`packages/api-client`** | Shared API client helpers | Transpiled by apps | — |

### Maintainability Rules
1. **Strict App Isolation**: `apps/storefront`, `apps/admin`, and `apps/backend` never import files directly from one another.
2. **Shared Code Only in `packages/*`**: Reusable UI components, logos, and types belong in `packages/ui`, `packages/config`, or `packages/shared-types`.
3. **Independent Deploys**: Each app can be built, tested, and deployed independently (`pnpm --filter @av/<app> build`).

## Quick Start (Local Development)

```bash
pnpm install
cd apps/backend && npx prisma migrate deploy && npx prisma db seed && cd ../..
pnpm dev
```

## Documentation
- [FREE_CLOUD_DEPLOYMENT_GUIDE.md](docs/FREE_CLOUD_DEPLOYMENT_GUIDE.md)
- [AV_BROTHERS_BRAND_AND_ARCHITECTURE.md](docs/AV_BROTHERS_BRAND_AND_ARCHITECTURE.md)
