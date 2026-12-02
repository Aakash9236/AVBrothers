# AV Brothers — Admin Control Center (`apps/admin`)

Independent Next.js 15 internal operations & business control center.

## Folder Separation
- `src/app/` — Admin App Router pages (`/`, `/login`, `/products`, `/categories`, `/inventory`, `/promotions`, `/orders`, `/returns`, `/customers`, `/reviews`, `/cms`, `/staff`, `/settings`).
- `src/components/` — Admin-only layout & providers (`AdminShell`, `AdminProviders`).
- `src/lib/` — Admin API client (`api.ts`, proxies `/v1/*` via `next.config.ts`).

## Shared Packages Used
- `@av/ui` (`AvLogo`, `SplashScreen`, `DataTable`, `AreaTrendChart`, `DonutChart`, `Badge`, `Skeleton`, `ErrorBoundary`)

## Commands
```bash
pnpm --filter @av/admin dev        # http://localhost:3001
pnpm --filter @av/admin type-check
pnpm --filter @av/admin build
```
