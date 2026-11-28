# Security Plan

## 1. Authentication Security
- **Password hashing**: bcrypt with cost factor 12 (adaptive)
- **JWT**: RS256 asymmetric signing (private key backend-only)
- **Access token TTL**: 15 minutes
- **Refresh token TTL**: 7 days, stored as httpOnly, Secure, SameSite=Strict cookie
- **Refresh token rotation**: New refresh token issued on every refresh
- **Refresh token reuse detection**: If used refresh token is detected, all user sessions revoked immediately (token theft detection)
- **Admin 2FA**: TOTP via speakeasy (Google Authenticator compatible)
- **Session revocation**: Token blacklist in Redis for logout/security events

## 2. API Security
- **Helmet.js**: Sets security headers (X-Content-Type-Options, X-Frame-Options, CSP, HSTS, etc.)
- **CORS**: Strict allowlist (only storefront + admin origins)
- **Rate limiting**: `@nestjs/throttler` per-route configuration
  - Auth endpoints: 10/15min per IP
  - OTP: 3/10min per phone
  - Public APIs: 300/min per IP
  - Authenticated: 120/min per user
- **Input validation**: class-validator + class-transformer on all DTOs
- **SQL injection**: Prisma parameterized queries only; no raw string interpolation
- **XSS**: Input sanitization, Content-Security-Policy header
- **CSRF**: SameSite cookie attribute; additional CSRF token for state-changing forms if needed

## 3. Payment Security
- **Never trust frontend**: Payment verification done only via Razorpay webhook (server-to-server)
- **Webhook verification**: HMAC-SHA256 signature verification on every Razorpay webhook
- **Idempotency**: Each payment attempt has a unique idempotency key; duplicates rejected
- **Amount validation**: Backend recomputes order amount; frontend-submitted amounts are ignored
- **COD validation**: COD orders verified against pincode serviceability and amount limits
- **PCI compliance**: No card data ever touches our servers (Razorpay handles tokenization)

## 4. Admin Security
- **2FA mandatory** for all admin accounts
- **Role-based access control** enforced at API level (NestJS Guards)
- **Audit logs** for all admin write operations (what changed, who, when)
- **IP allowlist** (optional, configurable): Admin API can be restricted to office IPs
- **Session timeout**: Admin sessions expire after 2 hours of inactivity
- **Sensitive actions**: Require password re-confirmation (delete products, process refunds)

## 5. File Upload Security
- Validate MIME type server-side (not just file extension)
- Maximum file size: 10MB per image
- Files uploaded directly to S3 via pre-signed URLs (backend generates presigned URL, client uploads directly)
- S3 bucket is NOT publicly accessible; files served via CloudFront only
- Image metadata stripped on upload (privacy)

## 6. Data Security
- **Encryption at rest**: AWS RDS encryption enabled
- **Encryption in transit**: TLS 1.3 everywhere
- **Secrets management**: AWS Secrets Manager in production; never commit .env files
- **Database credentials**: Rotate regularly; principle of least privilege
- **PII handling**: Email, phone, address stored; never logged in plaintext
- **GDPR readiness**: User data export and deletion endpoints available

## 7. Infrastructure Security
- **VPC**: Backend and database in private subnets; only load balancer in public subnet
- **Security groups**: Database accepts connections only from backend subnet
- **WAF**: AWS WAF on Application Load Balancer (SQL injection, XSS rules)
- **DDoS**: AWS Shield Standard enabled
- **Backups**: Automated RDS daily backups, 7-day retention; S3 versioning enabled

## 8. OWASP Top 10 Mitigations
| Risk | Mitigation |
|---|---|
| Broken Access Control | RBAC guards on every protected route; ownership checks |
| Cryptographic Failures | bcrypt, TLS everywhere, encrypted secrets |
| Injection | Prisma parameterized queries, class-validator |
| Insecure Design | Threat modeling per module; security-first architecture |
| Security Misconfiguration | Helmet, strict CORS, Dockerfile non-root user |
| Vulnerable Components | Dependabot alerts; regular `npm audit` in CI |
| Auth Failures | JWT + 2FA + rate limiting + token rotation |
| Software Integrity | npm lockfile, Docker image signing |
| Logging Failures | Structured pino logs, Sentry, CloudWatch |
| SSRF | No user-controlled URL fetching; allowlist for image URLs |
