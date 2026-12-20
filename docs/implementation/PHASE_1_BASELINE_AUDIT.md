# Phase 1 Backend Stabilization — Task 0: Baseline Audit & Implementation Readiness

**Audit Date:** 2026-12-20  
**Mode:** Read-Only Baseline Verification  
**Authoritative Requirements:** [BRD.md](../requirements/BRD.md), [SRS.md](../requirements/SRS.md)  
**Scope:** `server/` and `@maharaja-brands/shared`

---

## 1. Current Backend Architecture & Baseline
- **Runtime / Stack:** Node.js `>=20.0.0`, Express `^4.19.2`, TypeScript `^5.4.0`, Mongoose `^8.3.0`, Zod `^3.22.4`, `express-validator ^7.0.1`, Razorpay `^2.9.4`, Cloudinary `^2.1.0`, `@google/generative-ai ^0.11.0`.
- **Entry Point:** `server/src/index.ts` (mounts `helmet`, `cors`, single global `express-rate-limit`, `express.json`, `cookieParser`, `compression`, `sanitizeBody`, `/health`, `/api`, `notFoundHandler`, `errorHandler`; calls `start()` unconditionally on module import).
- **TypeScript Baseline:** `npm run build --workspace=shared` and `npx --workspace=server tsc --noEmit` both exit `0`.
- **Test Baseline:** **58** test cases exist across 4 files (`auth.test.ts`: 12, `cart.test.ts`: 17, `orders.test.ts`: 17, `products.test.ts`: 12), using Vitest + `mongodb-memory-server`. **Unverified:** `npm run test --workspace=server` hung >2m23s during `mongodb-memory-server` binary download/startup (no cached binary in `%LOCALAPPDATA%\mongodb-binaries` or `%USERPROFILE%\.cache\mongodb-binaries`).

---

## 2. Verification of Historical Backend Findings (All 10 Confirmed)

| # | Finding | Status | Exact File & Line Evidence |
|---|---------|--------|----------------------------|
| 1 | `GET /api/orders/admin` route shadowing | **CONFIRMED** | `server/src/routes/orders.ts:27` registers `router.get('/:id', authenticateUser, param('id').isMongoId(), ...)` **before** `router.get('/admin', authenticateAdmin, ...)` at line `32`. Requests to `GET /api/orders/admin` match `/:id` with `id="admin"`, failing `authenticateUser` (`401`) and `isMongoId()`. |
| 2 | Payment verification deducts stock for only the first order item | **CONFIRMED** | `server/src/services/order.ts:163-171` calls `confirmStockDeduction(order.items[0].productId..., order.items[0].variantId..., order.items[0].quantity, ...)` instead of looping over all `order.items`. |
| 3 | Inventory reservation ignores `reserved` stock | **CONFIRMED** | `server/src/services/inventory.ts:81` queries `{ variantId, available: { $gte: params.quantity } }` instead of checking `(available - reserved) >= params.quantity`, allowing concurrent overselling. |
| 4 | Invalid `ObjectId` conversion from `orderNumber` | **CONFIRMED** | `server/src/services/order.ts:57-65` and `308-316` pass `orderId: orderNumber` (`MB...` string) to `reserveStock` / `releaseStock`; `server/src/services/inventory.ts:96`, `127`, `173` call `new Types.ObjectId(params.orderId)` / `new Types.ObjectId(orderId)`, throwing `BSONError`. |
| 5 | Admin settings expose sensitive credentials | **CONFIRMED** | `server/src/controllers/settings.ts:51-62` (`getAdminSettings`) returns the raw `ShopSettingsModel` document, exposing `razorpay.keySecret`, `razorpay.webhookSecret`, `cloudinary.apiSecret`, and `gemini.apiKey`. |
| 6 | Client-controlled payment amount | **CONFIRMED** | `server/src/controllers/orders.ts:11-34` (`createRazorpayOrderForCheckout`) reads `amount` directly from `req.body` via `createRazorpayOrderSchema` without recomputing from cart/order items. |
| 7 | Missing Razorpay webhook | **CONFIRMED** | `verifyWebhookSignature` is defined in `server/src/services/razorpay.ts:94-100`, **but** no webhook route exists in `server/src/routes/orders.ts` and `express.json()` in `server/src/index.ts:44` does not preserve `rawBody`. |
| 8 | Missing customer address endpoints | **CONFIRMED** | `server/src/routes/auth.ts:1-28` has no `/addresses` routes (`client/src/store/authStore.tsx` calls `/auth/addresses/*` which 404). |
| 9 | Missing SMS/OTP provider integration | **CONFIRMED** | `server/src/controllers/auth.ts:14-35` (`sendOTP`) generates a 6-digit OTP via `Math.random()`, stores it plaintext in `UserModel`, and returns it only when `NODE_ENV === 'development'`—no SMS gateway is integrated. |
| 10 | Missing wholesale packaging & 4-channel order-source support | **CONFIRMED** | `server/src/models/Product.ts` models fixed retail variants only (no `sellingMethod` `fixed-pack`/`loose-weight`/`both` or packet-sum validation); `server/src/models/Order.ts` lacks `source` (`WEBSITE`, `WHATSAPP`, `PHONE_CALL`, `WALK_IN`) and shop-assisted customer creation. |

*(Result: **0** of the 10 historical findings are already fixed.)*

---

## 3. Additional Critical Defects Discovered

1. **`updateOrderStatus` Duplicate `$set` Overwrites `status` (`server/src/services/order.ts:280-296`):**
   - Spreading `...(status === 'dispatched' && { $set: { dispatchedAt, dispatchedBy } })` into the same update object overwrites the earlier `$set: { status }` key! Transitions to `dispatched`, `delivered`, `completed`, and `cancelled` via `updateOrderStatus` **never update `order.status` in MongoDB**.
   - Also, `updateOrderStatus` never validates transitions against `canTransitionOrderStatus`.
2. **`cancelOrder` Double-Release & Return Normalization (`server/src/services/order.ts:300-337`):**
   - Does not guard against cancelling an already-cancelled order (allowing duplicate `releaseStock` calls) and returns raw `updatedOrder as Order | null` without `convertMongooseOrder()`. Same raw return in `confirmOrder` (`line 268`).
3. **Dual Stock Source of Truth (`ProductModel.variants[].stock` vs. `StockLevelModel`):**
   - `placeOrder` (`controllers/orders.ts:78`) and `cart.ts` check `ProductVariant.stock`, while `services/inventory.ts` updates `StockLevelModel` without syncing `ProductVariant.stock`. Also `controllers/inventory.ts:35` calls `.populate('variantId')` on an embedded subdocument (no-op).
4. **3-Step Verification Workflow Defects:**
   - `routes/orders.ts:39` requires `orders:verify-payment` for all 4 actions (`verify-payment`, `contact-customer`, `verify-address`, `confirm`), blocking `staff`.
   - `contactCustomer` (`services/order.ts:181`) and `verifyAddress` (`line 210`) do not update `order.status`, and `confirmOrder` (`line 244`) requires `addressVerified` even for `pickup` orders.
5. **Pricing & Validation Gaps:**
   - `placeOrder` (`controllers/orders.ts:82-104`) ignores `variant.price.sale`, hardcodes `discount = 0`, `deliveryCharge = 0`, `tax = 0`, and `createOrderSchema` (`validators/schemas.ts:91-102`) does not require `deliveryAddress` when `deliveryType === 'delivery'`.
   - `updateProfile` (`controllers/auth.ts:226-245`) has no Zod/express-validator schema.
   - `server/src/config/env.ts:9-11` has hardcoded JWT secret fallbacks.
   - `server/src/middleware/validation.ts:27-54` (`sanitizeBody`) mutates all request strings globally.
   - `server/src/index.ts` mounts only 1 global rate limiter (`RATE_LIMITS` in `shared/` unused) and disables Helmet CSP unconditionally.
   - `shared/src/constants.ts` has corrupted Tamil strings and hardcoded owner PII (`Report Appendix A`).
   - `ROLE_PERMISSIONS` in `shared/src/constants.ts` does not match approved Father / Mother (`orders`, `inventory`, `reports` only) / Brother (`no user admin`) roles.

---

## 4. Defect Dependency Map & Recommended Implementation Sequence

```text
[1. Env & Security Hygiene] (env.ts fail-fast, strip settings secrets, remove global sanitizeBody)
        │
        ▼
[2. Shared Types & RBAC] (Father/Mother/Brother roles, wholesale Product/OrderItem, 4-source enum)
        │
        ├──▶ [3. Inventory & Stock Unification] (fix ObjectId ref, (available-reserved)>=qty, multi-item confirm, transaction)
        │           │
        │           ▼
        ├──▶ [4. Orders, Pricing & Verification] (fix /admin route order, updateOrderStatus $set bug, sale/delivery/coupon calc, pickup verification)
        │           │
        │           ▼
        └──▶ [5. Razorpay Server Amount + Webhook] (rawBody HMAC, idempotent webhook, server-computed amount)
        │
[6. Auth, Addresses & Shop-Assisted Customers] (address CRUD, profile Zod, OTP security + SMS provider abstraction)
        │
[7. Cloudinary Upload & Verification Tests] (admin image upload route, full Vitest suite)
```

---

## 5. Environment Configuration & MongoDB Transaction Readiness

- **Required Env Keys (from `server/.env.example`, values omitted):**
  - Core: `NODE_ENV`, `PORT`, `MONGO_URI`, `CORS_ORIGIN`
  - Auth: `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_REFRESH_SECRET`, `JWT_REFRESH_EXPIRES_IN`
  - Rate Limiting: `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`
  - Razorpay: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAY_TEST_MODE`
  - Media & AI: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `GEMINI_API_KEY`
  - *New Required for Phase 1:* SMS/OTP provider credentials (once provider + DLT are selected).
- **MongoDB Transaction Support:**
  - Local `MongoDB` Windows service is **Running** on `127.0.0.1:27017` (`TcpTestSucceeded: True`), but `mongosh` is not in `PATH` to verify `rs.status()`.
  - **Risk:** `services/inventory.ts` uses `session.withTransaction(...)`, which **requires a MongoDB Replica Set** (standalone `mongod` will throw `Transaction numbers are only allowed on a replica set member or mongos`). Staging/dev must use MongoDB Atlas or a local replica set.

---

## 6. Test Strategy & Safest Execution Plan
- **Never run tests against production or local dev `maharaja-brands` DB** (`server/src/test/setup.ts` calls `deleteMany({})` in `afterEach`).
- **Safest execution:**
  1. Pre-cache or provide a dedicated `mongodb-memory-server` binary (or dedicated local/Atlas **test-only** replica set URI when `NODE_ENV=test`) so `vitest run` does not hang downloading ~880 MB.
  2. Guard `start()` in `server/src/index.ts` when `NODE_ENV === 'test'` so importing `app` in Supertest does not bind ports.
  3. Add unit/integration tests for every bug fixed in Sections 2–3 before marking Phase 1 complete.

---

## 7. Risks & Unresolved Business Decisions
- **SRS `TBD-006/007` vs. `BRD §6.1`:** Align `SRS` with `BRD` (Mother reports `Yes`, Brother user-admin `No`).
- **Open `TBD-001..022`:** Serviceable villages/PINs, loose-weight precision (`0.1kg` vs `0.25kg`), mixed-pack rules, accepted direct payment modes, cancellation/refund SLAs, and SMS/DLT provider selection.
