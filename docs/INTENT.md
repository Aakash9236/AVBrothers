# AV Atelier — Project Intent & Architectural Guardrails

> **Purpose**: Defines *why* this platform is built the way it is, the brand & UX principles, scalability targets, and non-negotiable engineering rules.

---

## 1. Business & Product Intent
- **Single-Brand Luxury Fashion Platform**: Built exclusively for **AV Atelier** (not a multi-vendor marketplace), targeting the Indian market (`INR`, Razorpay, Shiprocket, Indian phone/pincode formats).
- **Zero-Hardcode Operations**: Categories, subcategories, product attributes, variants, pricing rules, offers, coupons, and homepage sections must be 100% configurable from the Admin Panel without code deployments.

## 2. Scale & Reliability Intent
- **Target Growth**: Engineered to scale cleanly toward **10–20 lakh (1–2 million) registered users** and seasonal drop spikes.
- **Architecture Choice**: **NestJS Modular Monolith** with strict module boundaries, stateless JWT auth, Redis cache-aside (never caching inventory), BullMQ background offloading, and PostgreSQL row-level locking (`SELECT ... FOR UPDATE`) + `CHECK` constraints so inventory never oversells.
- **Financial Integrity**: All monetary values are stored as integer **paise**; all prices, discounts, shipping, and Razorpay signatures/webhooks (`rawBody`) are verified strictly on the server.

## 3. Brand Identity & UI/UX Intent
- **Visual Identity**: Warm luxury editorial aesthetic — **Warm Ivory** (`#FDFAF6`), **Deep Espresso** (`#1A1209`), **Warm Dark Brown** (`#3D2B1F`), **Muted Gold** (`#8B6914`), paired with `Playfair Display` (editorial headings), `Inter` (UI/body), and `JetBrains Mono` (SKUs/order numbers).
- **Design Discipline**: Inspired by Nike/COS/Apple restraint — generous whitespace, `3:4` product photography as the hero, sharp-luxury `2px` radii, accessible contrast (WCAG 2.2 AA), and purposeful `framer-motion` micro-interactions that respect `prefers-reduced-motion`.

## 4. Engineering Guardrails
1. **No Fake Flows**: Every visible button, form, and integration must connect to real backend logic (or be clearly gated on external credentials with safe test-mode behavior).
2. **Preserve Working Functionality**: Iterate phase-by-phase with `tsc --noEmit`, `jest`, and `next build` passing after changes.
3. **Evidence Over Claims**: Never claim load-test capacity without running `k6` and recording measured results.
