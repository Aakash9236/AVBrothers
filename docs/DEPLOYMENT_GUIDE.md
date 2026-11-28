# Deployment Guide

## 1. Local Development Setup

### Prerequisites
- Node.js 20+ LTS
- pnpm 9+
- Docker Desktop

### Quick Start
```bash
# 1. Clone and install dependencies
git clone <repo>
cd clothing-brand-platform
pnpm install

# 2. Start infrastructure (PostgreSQL + Redis)
docker-compose up -d postgres redis

# 3. Configure environment
cp apps/backend/.env.example apps/backend/.env
# Edit .env with your values

# 4. Run database migrations
cd apps/backend
pnpm prisma migrate dev

# 5. Seed database (creates admin user, default roles, permissions)
pnpm prisma db seed

# 6. Start all apps (from root)
pnpm dev
# Storefront: http://localhost:3000
# Admin:      http://localhost:3001
# Backend:    http://localhost:4000
# API Docs:   http://localhost:4000/api/docs (Swagger)
```

## 2. Environment Variables

### Backend (apps/backend/.env)
```env
# App
NODE_ENV=development
PORT=4000
API_URL=http://localhost:4000

# Database
DATABASE_URL=postgresql://avuser:avpassword@localhost:5432/avbrand

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_ACCESS_SECRET=<generate with: openssl rand -base64 64>
JWT_REFRESH_SECRET=<generate with: openssl rand -base64 64>
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# AWS
AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_BUCKET=avbrand-media
AWS_CLOUDFRONT_DOMAIN=media.avbrand.com

# Razorpay
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=

# Shiprocket
SHIPROCKET_EMAIL=
SHIPROCKET_PASSWORD=

# Email (AWS SES)
SES_REGION=ap-south-1
SES_FROM_EMAIL=noreply@avbrand.com

# SMS (MSG91)
MSG91_AUTH_KEY=
MSG91_SENDER_ID=AVBRAND

# Sentry
SENTRY_DSN=

# Admin 2FA
TOTP_ISSUER=AV Brand Admin
```

### Storefront (apps/storefront/.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:4000/v1
NEXT_PUBLIC_RAZORPAY_KEY_ID=
NEXT_PUBLIC_CDN_URL=http://localhost:4000
```

### Admin (apps/admin/.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:4000/v1
NEXT_PUBLIC_CDN_URL=http://localhost:4000
```

## 3. Docker Compose (Development)
```yaml
version: '3.9'
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: avuser
      POSTGRES_PASSWORD: avpassword
      POSTGRES_DB: avbrand
    ports: ["5432:5432"]
    volumes: [postgres_data:/var/lib/postgresql/data]

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]
    volumes: [redis_data:/data]

  pgadmin:
    image: dpage/pgadmin4
    environment:
      PGADMIN_DEFAULT_EMAIL: admin@avbrand.com
      PGADMIN_DEFAULT_PASSWORD: admin
    ports: ["5050:80"]

volumes:
  postgres_data:
  redis_data:
```

## 4. Production Infrastructure (AWS)

### Architecture
```
Route 53 (DNS)
    ↓
CloudFront (CDN)
    ├── /api/* → Application Load Balancer → EC2 (Backend)
    ├── /* (storefront) → S3 Static + CloudFront (or Next.js on EC2)
    └── /admin/* → S3 Static + CloudFront (or Next.js on EC2)
         ↓
    Private VPC:
    ├── EC2 Auto Scaling Group (Backend NestJS)
    ├── RDS PostgreSQL (Multi-AZ)
    ├── ElastiCache Redis
    └── S3 (Media bucket)
```

### Production Build
```bash
# Build all apps
pnpm build

# Docker build
docker build -f infrastructure/docker/Dockerfile.backend -t avbrand-backend .
docker build -f infrastructure/docker/Dockerfile.storefront -t avbrand-storefront .
docker build -f infrastructure/docker/Dockerfile.admin -t avbrand-admin .

# Push to ECR
aws ecr get-login-password --region ap-south-1 | docker login ...
docker push <ecr-url>/avbrand-backend:latest

# Run migrations on production
DATABASE_URL=<prod-url> pnpm prisma migrate deploy
```

## 5. Health Checks
- Backend: `GET /health` → `{ status: "ok", db: "ok", redis: "ok" }`
- Uptime monitoring: AWS CloudWatch alarms on ALB 5xx rate
