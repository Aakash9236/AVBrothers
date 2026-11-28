# Testing Strategy

## 1. Testing Pyramid

```
         ┌──────────┐
         │  E2E     │  Playwright (10-20 critical flows)
         ├──────────┤
         │Integration│  Supertest + Jest (all API endpoints)
         ├──────────┤
         │  Unit    │  Jest (business logic, services, utils)
         └──────────┘
              Load Testing: k6 (checkout flow, product listing)
```

## 2. Unit Tests (Jest)
Target: All service layer business logic

Priority modules:
- `PricingService.calculateFinalPrice()` — comprehensive test cases
- `InventoryService.reserveStock()` — concurrency edge cases
- `OfferService.applyBestOffer()` — complex discount logic
- `OrderService.createOrder()` — state machine validation
- `PaymentService.verifyRazorpaySignature()` — security critical

Coverage target: > 80% on service layer

## 3. Integration Tests (Supertest + Jest)
- Spin up full NestJS app with test database
- Test database: PostgreSQL in Docker (separate from dev)
- Seed test data before each test suite
- Clean up after each test suite

Test flows per module:
- Auth: Register → Email verify → Login → Refresh → Logout
- Cart: Add → Update → Remove → Apply coupon → Validate
- Checkout: Validate → Place order → Payment webhook → Confirm
- Orders: Create → Status progression → Cancellation → Refund

## 4. E2E Tests (Playwright)
Critical user journeys:
1. Product discovery → Product detail → Add to cart → Checkout → Payment → Order confirmation
2. Register → Verify email → Login → Browse → Purchase
3. Return request → Admin approval → Refund processing
4. Admin: Create product → Set inventory → Publish → View in storefront
5. Admin: Create coupon → Customer applies coupon → Verify discount

## 5. Load Testing (k6)
Scenarios:
- Homepage: 1000 concurrent users, 5 min ramp-up
- Product listing: 500 concurrent, various filters
- Checkout flow: 100 concurrent checkout attempts on same products (inventory race condition test)

Acceptance criteria:
- p95 < 500ms for product listing
- p95 < 1000ms for checkout
- 0 inventory oversells under concurrent load

## 6. Test Infrastructure
```json
// jest.config.ts
{
  "testEnvironment": "node",
  "roots": ["<rootDir>/src"],
  "testMatch": ["**/*.spec.ts", "**/*.test.ts"],
  "moduleNameMapper": { "@/(.*)": "<rootDir>/src/$1" },
  "coverageThreshold": { "global": { "lines": 80 } }
}
```

## 7. CI Pipeline (GitHub Actions)
```yaml
on: [push, pull_request]
jobs:
  test:
    - Lint (ESLint + Prettier)
    - Type check (tsc --noEmit)
    - Unit tests
    - Integration tests (with PostgreSQL + Redis services)
    - Build check (next build + nest build)
  e2e:
    - Only on main branch
    - Playwright against staging deployment
```
