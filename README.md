# AV Brand — Premium Clothing E-Commerce Platform

A complete, production-ready, backend-driven e-commerce platform for a single clothing brand. Built as a pnpm monorepo with a NestJS Modular Monolith backend, Next.js 15 Customer Storefront, Next.js 15 Admin Business Control Center, BullMQ Worker, PostgreSQL (Prisma), and Redis.

## Architecture

- **`apps/backend`** — NestJS 10 REST API (port `4000`, Swagger at `/api/docs`)
- **`apps/storefront`** — Next.js 15 Customer Storefront (port `3000`)
- **`apps/admin`** — Next.js 15 Admin Panel (port `3001`)
- **`apps/worker`** — BullMQ background job processor (emails, alerts)
- **`packages/*`** — Shared TypeScript types (`@av/shared-types`), Zod validation (`@av/validation`), API client, config
- **`docs/`** — Complete architectural, database, API, security, performance, and UI/UX specifications

## Prerequisites

- Node.js 20+ (tested on Node v22.13.1)
- pnpm 9.14.2 (`npm install -g pnpm@9.14.2`)
- Docker Desktop (for PostgreSQL 16, Redis 7, pgAdmin, MailDev)

## Quick Start (Local Development)

```bash
# 1. Install all workspace dependencies
pnpm install

# 2. Start PostgreSQL, Redis, pgAdmin, and MailDev
docker-compose up -d

# 3. Configure backend environment (already pre-populated for local dev)
cp apps/backend/.env.example apps/backend/.env

# 4. Run Prisma migrations & seed initial roles, super admin, attributes, categories, and sample product
cd apps/backend
npx prisma migrate dev --name init
npx prisma db seed
cd ../..

# 5. Start all apps in parallel
pnpm dev
```

### Default Local URLs & Credentials

- **Customer Storefront**: http://localhost:3000
- **Admin Panel**: http://localhost:3001 (Default Super Admin: `admin@avbrand.com` / `Admin@123456`)
- **Backend API**: http://localhost:4000/v1
- **Swagger API Docs**: http://localhost:4000/api/docs
- **MailDev Web UI**: http://localhost:1080
- **pgAdmin**: http://localhost:5050

## Verification & Testing

```bash
# Backend type-check, unit tests, and build
cd apps/backend
npx tsc --noEmit
npx jest
pnpm build

# Storefront production build
cd apps/storefront && pnpm build

# Admin production build
cd apps/admin && pnpm build

# Worker build
cd apps/worker && pnpm build
```

## External Credentials Required for Production

Update `apps/backend/.env` with your production keys before deploying:
- **Razorpay**: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- **AWS S3 / CloudFront**: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_BUCKET`, `AWS_CLOUDFRONT_DOMAIN`
- **Shiprocket**: `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`
- **MSG91 (SMS OTP)**: `MSG91_AUTH_KEY`, `MSG91_OTP_TEMPLATE_ID`
- **AWS SES / SMTP**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`
