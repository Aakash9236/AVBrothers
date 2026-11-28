# Performance and Scalability

## 1. Frontend Performance

### Core Web Vitals Targets
| Metric | Target | Strategy |
|---|---|---|
| LCP | < 2.5s | Preloaded hero images, SSR, CDN |
| FID/INP | < 100ms | Minimal JS in critical path |
| CLS | < 0.1 | Reserved image dimensions, font preload |
| TTFB | < 600ms | Edge caching, optimized SSR |

### Image Optimization
- All product images: WebP format (Sharp on upload)
- Responsive images: 3 sizes per image (480, 800, 1200px)
- Next.js `<Image>` component with blur placeholder
- Lazy loading for below-fold images
- Priority loading for LCP images (hero, first product row)
- CloudFront CDN for all media

### JavaScript Optimization
- Code splitting per route (Next.js App Router automatic)
- Dynamic imports for heavy components (image gallery, rich text editor)
- Zustand: minimal global state
- TanStack Query: aggressive caching, background refetch

## 2. Backend Performance

### Database Optimization
- Connection pooling: PgBouncer (transaction mode, 20 connections per app instance)
- Query optimization: Prisma query analysis in development (logging slow queries)
- Indexes: All FK columns, common filter columns, full-text search
- Pagination: Cursor-based for feed-style lists; keyset pagination for ordering
- Select only needed fields: `select` in Prisma queries (avoid SELECT *)
- N+1 prevention: Prisma `include` or DataLoader pattern for nested data

### Caching Architecture
```
Request → Redis cache check
         ↓ (cache hit)    → Return cached response
         ↓ (cache miss)   → Query PostgreSQL → Store in Redis → Return
```

Cache keys convention: `{resource}:{id}:{version}` or `{resource}:list:{query_hash}`

Invalidation triggers:
- Product updated → Invalidate `product:{slug}`, `products:list:*`, `category:{slug}:products`
- Category updated → Invalidate `categories:tree`, `category:{slug}`
- CMS updated → Invalidate `cms:homepage`
- Inventory updated → NOT cached (always fresh to prevent overselling)

### API Response Optimization
- Compression: gzip/br via nginx reverse proxy
- Field selection: `?fields=id,title,price` for lightweight list responses
- Efficient pagination: Return cursor + data, no COUNT(*) on every request

## 3. Scalability Design

### Horizontal Scaling
```
Load Balancer (AWS ALB)
    ├── Backend Instance 1 (NestJS)
    ├── Backend Instance 2 (NestJS)
    └── Backend Instance N (NestJS)
         ↓
    PostgreSQL RDS (Primary + Read Replica)
    Redis Cluster
```

- Stateless backend: All session data in Redis, no in-memory session state
- Session-less design: JWT-based authentication (no sticky sessions needed)
- Shared Redis: Cart, session, cache shared across all instances

### Database Scaling Path
1. **Phase 1** (now): Single PostgreSQL RDS instance with connection pooling
2. **Phase 2** (10k+ daily orders): Add read replica for analytics/reporting queries
3. **Phase 3** (sustained 100k+ users): Consider partitioning `order_items` and `stock_movements` by date

### Background Job Scaling
- BullMQ workers run in separate `apps/worker` process
- Scale worker instances independently of API instances
- Job deduplication via BullMQ job IDs

## 4. Traffic Spike Handling (Sale Events)
- Pre-warm Redis cache 30 min before sale start
- Pre-warm CDN by crawling key product pages
- Increase min/max RDS connections before spike
- Rate limit non-critical endpoints more aggressively during sale
- Queue-based inventory reservation to absorb burst (optional Phase 2)
- Database advisory locks for concurrent checkout (critical path)

## 5. Monitoring & Alerting
| Metric | Tool | Alert Threshold |
|---|---|---|
| API p95 latency | CloudWatch | > 500ms |
| Error rate | Sentry | > 1% |
| DB connections | CloudWatch | > 80% of pool |
| Redis memory | CloudWatch | > 70% |
| Inventory conflicts | Custom metric | > 0 oversells |
| Queue depth | BullMQ metrics | > 1000 pending |
