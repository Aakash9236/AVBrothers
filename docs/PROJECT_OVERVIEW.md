# Project Overview — AV Clothing Brand Platform

## 1. Project Purpose
A complete, production-ready, premium e-commerce platform for a single clothing brand ("AV Brand") — not a multi-vendor marketplace. The platform enables the brand owner to sell clothing directly to customers via a beautiful storefront and manage every aspect of operations through a comprehensive admin panel.

## 2. Business Context
- **Brand type**: Single-brand clothing e-commerce
- **Target market**: India (INR currency, Razorpay payments, Shiprocket shipping, Indian phone/address formats)
- **Initial product scope**: Men's, Women's, Kids' clothing including T-shirts, Shirts, Jeans, Lowers, Hoodies, Sweatshirts, High-necks, Suits, Winter & Summer wear, Seasonal collections
- **Catalog is NOT finalized** — everything must be dynamically manageable through the admin panel

## 3. Key Stakeholders
| Role | Description |
|---|---|
| Brand Owner / Super Admin | Full control over all platform operations |
| Product Manager | Manages catalog, categories, variants |
| Inventory Manager | Manages stock levels and movements |
| Order Manager | Processes orders, handles cancellations |
| Marketing Manager | Manages offers, coupons, homepage CMS |
| Customer Support | Views customer data, handles returns |
| Customer | Browses, buys, tracks orders |

## 4. Platform Components
1. **Customer Storefront** (`apps/storefront`) — Next.js 15 / React / TypeScript
2. **Admin Panel** (`apps/admin`) — Next.js 15 / React / TypeScript
3. **Backend API** (`apps/backend`) — NestJS / TypeScript / Modular Monolith
4. **Background Worker** (`apps/worker`) — NestJS / BullMQ
5. **Shared Packages** — TypeScript types, Zod schemas, API client, config

## 5. Scale Targets
- 10–20 lakh (1–2 million) registered users
- Thousands of daily active users
- Traffic spikes during sale events (Diwali, New Year, etc.)
- Concurrent checkout requests handled via atomic inventory operations

## 6. Non-Goals (Phase 1)
- Multi-vendor marketplace
- Mobile native apps
- Microservices / Kubernetes
- International multi-currency support
- B2B wholesale portal

## 7. Tech Stack Summary
| Layer | Technology |
|---|---|
| Storefront | Next.js 15, React 19, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion, TanStack Query, Zustand, React Hook Form, Zod |
| Admin | Next.js 15, React 19, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, React Hook Form, Zod |
| Backend | NestJS 10, TypeScript, REST API, Modular Monolith, Prisma ORM 5 |
| Database | PostgreSQL 16, Redis 7 |
| Background Jobs | BullMQ |
| File Storage | AWS S3 + CloudFront CDN |
| Search | PostgreSQL full-text search (Phase 1), OpenSearch (Phase 2) |
| Payments | Razorpay |
| Shipping | Shiprocket |
| Email | Nodemailer + AWS SES |
| SMS | Twilio / MSG91 |
| Monitoring | Sentry, structured logging (pino) |
| Testing | Jest, Supertest, Playwright, k6 |
| Infrastructure | Docker, AWS EC2/RDS/S3/CloudFront |
