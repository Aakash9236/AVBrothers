# AV Brothers — Customer Storefront (`apps/storefront`)

Independent Next.js 15 customer-facing clothing e-commerce storefront.

## Folder Separation
- `src/app/` — App Router pages (`/`, `/products`, `/products/[slug]`, `/cart`, `/checkout`, `/account/*`, `/auth/*`, `/about`, `/contact`).
- `src/components/` — Storefront-only UI (`Header`, `Footer`, `ProductCard`, `CartDrawer`, `PriceBreakdownCard`).
- `src/lib/` — Storefront API client (`api.ts`, proxies `/v1/*` via `next.config.ts`) and dynamic store profile hook (`useStoreProfile.ts`).
- `src/store/` — Client state (`cart.ts`, `toast.ts`) via Zustand.

## Shared Packages Used
- `@av/ui` (`AvLogo`, `SplashScreen`, `ProductCardSkeleton`, `ErrorBoundary`)
- `@av/config` (`BRAND_CONFIG`)

## Commands
```bash
pnpm --filter @av/storefront dev        # http://localhost:3000
pnpm --filter @av/storefront type-check
pnpm --filter @av/storefront build
```
