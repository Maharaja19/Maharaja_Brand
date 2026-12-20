> **Historical Audit Record (2026-12-20):** Preserved as-is from the pre-approval codebase audit. The authoritative requirements baseline is now [BRD.md](../requirements/BRD.md) and [SRS.md](../requirements/SRS.md) (Responsive Web first, Wholesale packaging, 4 order channels, Father/Mother/Brother RBAC). Technical claims requiring fresh verification are tracked in [02_DOCUMENTATION_CONSISTENCY_REPORT.md](../documentation-governance/02_DOCUMENTATION_CONSISTENCY_REPORT.md).

# 09 â€” Production & Security Audit

## 1. Confirmed Security Defects

| # | Area | Finding | Risk | Location |
|---|------|---------|------|----------|
| 1 | **Secrets Exposure** | `GET /api/settings/admin` returns the full `ShopSettings` document, exposing `razorpay.keySecret`, `razorpay.webhookSecret`, `cloudinary.apiSecret`, and `gemini.apiKey` to any admin with `settings:read`. | **Critical** | `server/src/controllers/settings.ts` |
| 2 | **Hardcoded JWT Fallbacks** | `env.ts` falls back to `'your-super-secret-jwt-key-change-in-production'` if `JWT_SECRET` / `JWT_REFRESH_SECRET` are unset. | **High** | `server/src/config/env.ts` |
| 3 | **Payment Amount Trust** | `createRazorpayOrderForCheckout` accepts `amount` directly from the client request body instead of computing it server-side from verified cart/product prices. | **High** | `server/src/controllers/orders.ts` |
| 4 | **OTP Generation & Brute Force** | OTP uses `Math.random()` (non-CSPRNG), is stored in plaintext, has no failed-attempt lockout, and no SMS gateway is integrated. | **High** | `server/src/controllers/auth.ts` |
| 5 | **Unvalidated Profile Update** | `PUT /api/auth/profile` writes `req.body` fields (`name`, `email`, `language`) without Zod/express-validator schema validation. | **Medium** | `server/src/controllers/auth.ts` |
| 6 | **Global Body Sanitizer** | `sanitizeBody` strips `< > " ' &` from all `req.body` strings globally, corrupting passwords, URLs, and chat text while skipping objects inside arrays. | **Medium** | `server/src/middleware/validation.ts` |
| 7 | **CSP Disabled** | `helmet({ contentSecurityPolicy: false })` is unconditional across all environments. | **Low/Medium** | `server/src/index.ts` |

---

## 2. Missing Production Features

1. **Razorpay Webhook Verification:** `verifyWebhookSignature` exists in `services/razorpay.ts`, but no `/api/orders/razorpay/webhook` route exists and `express.json()` runs globally without preserving `rawBody` for HMAC verification.
2. **Per-Endpoint Rate Limiting:** `RATE_LIMITS` (`auth: 10/15m`, `search: 30/1m`, `payment: 10/1m`) are defined in `shared/src/constants.ts` but never mounted; only a single global 100 req/min limiter is active.
3. **Token Revocation:** `POST /api/auth/logout` clears cookies only; JWTs remain valid until expiry (no blacklist/refresh-token store). Also `authenticateUser`/`authenticateAdmin` ignore cookies and only read `Authorization: Bearer`.
4. **Image Upload Security:** No image upload route exists yet; when added, it must enforce MIME type, file size limits, and admin auth before streaming to Cloudinary.
5. **Audit Logging:** Admin actions (settings changes, product edits, order cancellations, stock adjustments) have no dedicated audit log collection beyond `Order.timeline` and `InventoryMovement`.
6. **Inventory Concurrency & Transactions:**
   - `reserveStock` checks `available >= quantity` instead of `(available - reserved) >= quantity` (allows overselling).
   - `placeOrder` reserves items in a loop without an outer MongoDB transaction (partial reservation leak if item 2 fails).
   - `reserveStock` / `confirmStockDeduction` pass `orderNumber` string to `new Types.ObjectId(orderId)` (throws `BSONError`).

---

## 3. Infrastructure Limitations & Recommendations

| Item | Limitation | Recommendation |
|------|------------|----------------|
| **MongoDB Transactions** | `withTransaction` requires a MongoDB Replica Set; standalone `mongod` fails. | Use MongoDB Atlas (M0+ supports replica sets) or configure a single-node replica set in staging/production. |
| **In-Memory Rate Limiter** | `express-rate-limit` uses default memory store (doesn't share state across instances). | Sufficient for single-instance MVP; add Redis store before horizontal scaling. |
| **Environment Variables** | Root `.env` and `server/.env` exist locally; ensure `.env` is never committed and rotate any keys if ever shared. | Enforce startup validation (fail fast if `JWT_SECRET`, `MONGO_URI`, `RAZORPAY_*` are missing in `production`). |
| **Backup & Recovery** | No automated DB backup script or retention policy documented. | Enable automated daily snapshots on MongoDB Atlas with point-in-time recovery. |
