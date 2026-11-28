# AV Brothers — Brand Identity & Enterprise Architecture

## 1. Brand Identity System

- **Brand Name**: **AV Brothers**
- **Tagline**: *Architectural Apparel & Modern Indian Craftsmanship*
- **Monogram & Crest** (`@av/ui` → `AvBrandMark`, `AvLogo`):
  - Octagonal architectural frame housing interlocking geometric **A** and **V** strokes.
  - Available in `horizontal`, `stacked`, `mark`, and `wordmark` variants across `dark`, `light`, and `gold` themes.
- **Favicons**: `apps/storefront/src/app/icon.svg` and `apps/admin/src/app/icon.svg`.
- **Canonical Palette** (`packages/ui/src/tokens.ts`):
  - **Obsidian** `#0F0E0C` (Primary dark surfaces, splash canvas, high-contrast CTAs)
  - **Warm Ivory** `#FAF8F4` (Primary light editorial canvas)
  - **Alabaster** `#F3EFE8` (Secondary card & panel surface)
  - **Champagne Gold** `#C5A059` (Luxury accent, monogram highlight, active indicators)
  - **Deep Bronze** `#8C6B32` (Accessible text accent on light surfaces)
- **Typography**:
  - Display: `Playfair Display`
  - UI & Body: `Inter`
  - Technical / SKUs / Order IDs: `JetBrains Mono`

## 2. Monorepo & Design System Architecture

- `packages/ui` (`@av/ui`): Shared enterprise component library (`AvLogo`, `SplashScreen`, `DataTable`, `AreaTrendChart`, `DonutChart`, `Badge`, `Skeleton`, `EmptyState`, `ErrorBoundary`, `AV_TOKENS`).
- `packages/config` (`@av/config`): Canonical brand and commerce policy constants (`BRAND_CONFIG`).
- `packages/shared-types`, `packages/validation`, `packages/api-client`: Shared contracts, Zod schemas, and Axios API client.
- `apps/storefront`: Next.js 15 customer storefront with session-smart animated `SplashScreen`, `next/image` responsive apparel cards with second-image hover swap, color swatches, quick-size hover add, pincode serviceability ETA, garment care accordions, and sticky mobile Add-to-Bag.
- `apps/admin`: Next.js 15 Enterprise Control Center with grouped domain navigation, live SVG `AreaTrendChart` & `DonutChart`, sortable/searchable/exportable `DataTable`, and `Platform Settings & Feature Flags` (`/settings`).
- `apps/backend` & `apps/worker`: NestJS modular monolith + BullMQ background worker backed by PostgreSQL 18 + Prisma with multi-warehouse inventory schema and DB-level `CHECK` constraints.
