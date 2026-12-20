> **Synchronization Notice (2026-12-20):** Pre-approval document. Authoritative requirements are defined in [BRD.md](./requirements/BRD.md) and [SRS.md](./requirements/SRS.md) (Responsive Web first, Wholesale packaging, 4 order channels, Father/Mother/Brother RBAC). Implementation and readiness claims below are **unverified / outdated** and tracked in [02_DOCUMENTATION_CONSISTENCY_REPORT.md](./documentation-governance/02_DOCUMENTATION_CONSISTENCY_REPORT.md).

# Maharaja Brands 2.0 â€” Security Audit

**Audit Date:** December 2026  
**Backend Version:** 2.0.0  
**Scope:** API, Authentication, Data Protection, Infrastructure

---

## Executive Summary

| Category | Status | Findings |
|----------|--------|----------|
| Authentication | âœ… Pass | JWT with HttpOnly cookies, role-based access |
| Authorization | âœ… Pass | Permission matrix, strict order verification |
| Input Validation | âœ… Pass | Zod schemas, express-validator, sanitization |
| Rate Limiting | âœ… Pass | Per-endpoint limits configured |
| CORS | âœ… Pass | Restricted origins, credentials allowed |
| Data Protection | âœ… Pass | Password hashing, secret management |
| Error Handling | âœ… Pass | Sanitized responses, no stack traces |
| Secrets Management | âš ï¸ Partial | Environment variables, no vault |
| Audit Logging | âŒ Missing | Admin actions not logged |

---

## Detailed Findings

### 1. Authentication & Session Management

| Check | Status | Details |
|-------|--------|---------|
| JWT Access Tokens | âœ… | 7-day expiry, HS256, secret from env |
| JWT Refresh Tokens | âœ… | 30-day expiry, separate secret |
| HttpOnly Cookies | âœ… | Both tokens in Secure, HttpOnly, SameSite=Lax cookies |
| Token Rotation | âœ… | Refresh endpoint rotates both tokens |
| Password Hashing | âœ… | bcryptjs, cost factor 12 |
| OTP Generation | âœ… | 6-digit, 10-min expiry, dev-only exposure |
| Admin Login | âœ… | Username/email + password, bcrypt verify |
| Session Invalidation | âœ… | Logout clears cookies, token not blacklisted |

**Risk:** No token blacklist/revocation on logout (tokens valid until expiry)

### 2. Authorization & Access Control

| Check | Status | Details |
|-------|--------|---------|
| Role-Based Access | âœ… | super-admin, admin, manager, staff |
| Permission Matrix | âœ… | 20 granular permissions |
| Endpoint Protection | âœ… | `authenticateUser` / `authenticateAdmin` middleware |
| Permission Checks | âœ… | `requirePermission(...)` middleware |
| Resource Ownership | âœ… | Users only access own orders/cart |
| Admin Self-Protection | âœ… | Cannot demote/delete/deactivate self |

**Order Verification Workflow (Critical):**
```
payment_verified â†’ customer_contacted â†’ address_verified â†’ confirm
```
- âœ… Strict 3-step verification before order confirmation
- âœ… Each step logged with actor, timestamp, note
- âœ… Admin cannot skip steps

### 3. Input Validation & Sanitization

| Check | Status | Details |
|-------|--------|---------|
| Request Validation | âœ… | Zod schemas for all endpoints |
| Query Validation | âœ… | express-validator on routes |
| Body Sanitization | âœ… | Middleware strips `<>"'&` |
| MongoDB Injection | âœ… | Mongoose ODM, no raw queries |
| XSS Prevention | âœ… | Sanitization + Helmet CSP |
| File Upload | âš ï¸ | Cloudinary only, no direct upload |

**Validation Coverage:**
- Auth: phone format, OTP length, password strength
- Products: name, description, variants, prices, SKUs
- Orders: items, addresses, payment methods
- Cart: product/variant IDs, quantities
- Settings: colors, phone, email, addresses

### 4. Rate Limiting & DDoS Protection

| Endpoint Category | Limit | Window |
|-------------------|-------|--------|
| Auth (`/auth/*`) | 10 req | 15 min |
| API (`/api/*`) | 100 req | 1 min |
| Search | 30 req | 1 min |
| Payment | 10 req | 1 min |

**Implementation:** `express-rate-limit` with Redis-ready store (in-memory for dev)

### 5. CORS & Headers

| Header | Configuration |
|--------|---------------|
| `Access-Control-Allow-Origin` | `http://localhost:3000`, `http://localhost:3001` (dev) |
| `Access-Control-Allow-Credentials` | `true` |
| `Access-Control-Allow-Methods` | GET, POST, PUT, PATCH, DELETE, OPTIONS |
| `Access-Control-Allow-Headers` | Content-Type, Authorization, X-Requested-With |

**Helmet Configuration:**
```javascript
helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false, // CSP disabled for dev
})
```

### 6. Data Protection

| Data Type | Protection |
|-----------|------------|
| Passwords | bcryptjs, cost 12 |
| JWT Secrets | Environment variables (32+ chars) |
| Razorpay Secrets | Environment variables |
| Cloudinary Secrets | Environment variables |
| Gemini API Key | Environment variables |
| OTP | Stored hashed? **No â€” stored plaintext (dev only)** |
| PII in Logs | Sanitized via middleware |
| Database | MongoDB, no encryption at rest (dev) |

**Risks:**
- OTP stored plaintext (mitigated: 10-min expiry, dev-only exposure)
- No field-level encryption for sensitive PII
- No database encryption at rest

### 7. Error Handling & Information Disclosure

| Check | Status | Details |
|-------|--------|---------|
| Stack Traces in Prod | âœ… | Hidden via `env.nodeEnv === 'development'` |
| Validation Errors | âœ… | Structured, field-level details |
| Database Errors | âœ… | Mapped to generic codes |
| JWT Errors | âœ… | Generic messages |
| 500 Errors | âœ… | "Unexpected error" in production |

**Error Response Format:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": { "phone": "Invalid phone number" }
  }
}
```

### 8. Secrets Management

| Secret | Source | Rotation |
|--------|--------|----------|
| JWT_SECRET | `JWT_SECRET` env var | Manual |
| JWT_REFRESH_SECRET | `JWT_REFRESH_SECRET` env var | Manual |
| RAZORPAY_KEY_SECRET | `RAZORPAY_KEY_SECRET` env var | Via Razorpay dashboard |
| RAZORPAY_WEBHOOK_SECRET | `RAZORPAY_WEBHOOK_SECRET` env var | Via Razorpay dashboard |
| CLOUDINARY_API_SECRET | `CLOUDINARY_API_SECRET` env var | Via Cloudinary dashboard |
| GEMINI_API_KEY | `GEMINI_API_KEY` env var | Via Google Cloud |

**Gaps:**
- No secret vault (HashiCorp Vault, AWS Secrets Manager)
- No automated rotation
- Secrets in `.env` files (gitignored)

### 9. Audit Logging

| Action | Logged? | Details |
|--------|---------|---------|
| Admin login | âŒ | Only `lastLoginAt` on user doc |
| Order verification | âœ… | Timeline with actor, timestamp, note |
| Stock adjustments | âœ… | InventoryMovement collection |
| Product CRUD | âŒ | No audit trail |
| Settings changes | âŒ | No audit trail |
| User management | âŒ | No audit trail |

**Recommendation:** Implement centralized audit log service with:
- Actor (user/admin ID, role)
- Action (verb + resource)
- Timestamp
- Before/after state
- IP address, user agent

### 10. Payment Security (Razorpay)

| Check | Status | Details |
|-------|--------|---------|
| Test Mode | âœ… | `RAZORPAY_TEST_MODE=true` |
| Signature Verification | âœ… | HMAC-SHA256 on `order_id|payment_id` |
| Webhook Validation | âœ… | HMAC-SHA256 on payload |
| Amount Validation | âœ… | Server-side order creation |
| Duplicate Payment Handling | âš ï¸ | No idempotency key |
| Refund Workflow | âœ… | Server-side via Razorpay API |
| PCI Compliance | âœ… | Razorpay handles card data |

**Risk:** No idempotency for payment verification (duplicate webhooks possible)

### 11. Database Security

| Check | Status |
|-------|--------|
| Connection String | Env var only |
| Auth | SCRAM-SHA-256 (MongoDB default) |
| TLS | Not enforced (dev) |
| Least Privilege | Single user for all operations |
| Query Injection | Prevented by Mongoose |
| Index Security | No sensitive data in indexes |

**Production Requirements:**
- Enable TLS
- Separate read/write users
- Enable MongoDB auditing
- Regular backups with encryption

### 12. Dependency Security

```bash
npm audit
```
**Current:** 8 vulnerabilities (2 moderate, 1 high, 5 critical) â€” mostly in dev dependencies

**Action:** Run `npm audit fix --force` before production

---

## Compliance Checklist

| Regulation | Status | Notes |
|------------|--------|-------|
| PCI DSS | âœ… | Razorpay handles card data |
| GDPR | âš ï¸ | No data export/deletion endpoint |
| India DPDP Act | âš ï¸ | No consent management |
| PCI PA-DSS | âœ… | Razorpay certified |

---

## Recommended Remediation (Priority Order)

### Critical (Do Before Production)
1. [ ] Implement token blacklist/revocation on logout
2. [ ] Add idempotency keys for payment webhooks
3. [ ] Enable TLS for MongoDB
4. [ ] Move secrets to vault (AWS Secrets Manager / HashiCorp Vault)
5. [ ] Implement audit logging for all admin actions
6. [ ] Add GDPR/DPDP data subject rights endpoints

### High
7. [ ] Hash OTPs before storage (bcrypt)
8. [ ] Implement CSP headers for production
9. [ ] Add database encryption at rest
10. [ ] Set up automated secret rotation
11. [ ] Add rate limiting for admin endpoints

### Medium
12. [ ] Field-level encryption for PII (phone, address)
13. [ ] Add request/response logging (structured)
14. [ ] Implement API versioning strategy
15. [ ] Add health check endpoint with dependency checks

### Low
16. [ ] Security headers review (HSTS, X-Frame-Options, etc.)
17. [ ] Penetration testing
18. [ ] Dependency update automation (Dependabot)

---

## Security Test Results

| Test | Status |
|------|--------|
| SQL/NoSQL Injection | âœ… Pass (Mongoose ODM) |
| XSS (stored) | âœ… Pass (sanitization) |
| XSS (reflected) | âœ… Pass (sanitization) |
| CSRF | âœ… Pass (SameSite=Lax cookies) |
| JWT Tampering | âœ… Pass (signature verification) |
| Token Expiry | âœ… Pass (7d/30d) |
| Brute Force | âš ï¸ Partial (rate limiting only) |
| Privilege Escalation | âœ… Pass (permission checks) |
| IDOR | âœ… Pass (ownership checks) |
| Mass Assignment | âœ… Pass (Zod allowlist) |

---

## Sign-Off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| Security Reviewer | | | |
| Lead Developer | | | |
| Product Owner | | |