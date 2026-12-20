> **Historical Audit Record (2026-12-20):** Preserved as-is from the pre-approval codebase audit. The authoritative requirements baseline is now [BRD.md](../requirements/BRD.md) and [SRS.md](../requirements/SRS.md) (Responsive Web first, Wholesale packaging, 4 order channels, Father/Mother/Brother RBAC). Technical claims requiring fresh verification are tracked in [02_DOCUMENTATION_CONSISTENCY_REPORT.md](../documentation-governance/02_DOCUMENTATION_CONSISTENCY_REPORT.md).

# 03 â€” Backend Audit (`server/`)

## 1. Entry Point, Configuration & Build Status
- **Entry Point:** `server/src/index.ts` (Express 4.19, `helmet`, `cors`, `express-rate-limit`, `compression`, `cookie-parser`, `morgan`, global `sanitizeBody`, `/health`, `/api` routes, `notFoundHandler`, `errorHandler`).
- **TypeScript Check:** `npx --workspace=server tsc --noEmit` **passed (exit code 0)**.
- **Test Infrastructure:** Vitest + Supertest + `mongodb-memory-server` (4 test files: `auth.test.ts`, `products.test.ts`, `cart.test.ts`, `orders.test.ts`).

---

## 2. Database & Models (`server/src/models/`)
12 Mongoose models are defined:
`User`, `AdminUser`, `Product`, `Cart`, `Order`, `InventoryMovement`, `StockLevel`, `ShopSettings`, `Offer`, `Coupon`, `Notification`, `Review`, `AIChatSession`, `AIChatMessage`.
- **Observation:** `StockLevelModel` and `ProductModel.variants[].stock` track stock separately, creating drift risk.
- **Observation:** `services/inventory.ts` uses `session.withTransaction(...)`, which **requires a MongoDB replica set** (Atlas or local RS) and will fail on a standalone MongoDB instance.

---

## 3. Route & Controller Audit (`server/src/routes/` & `controllers/`)

| Route Prefix | Implemented Endpoints | Verified Findings & Defects |
|--------------|-----------------------|-----------------------------|
| `/api/auth` | `POST /send-otp`, `/verify-otp`, `/admin/login`, `/refresh`, `GET /me`, `PUT /profile`, `POST /logout` | 1. **No SMS gateway** in `sendOTP` (returns OTP in `NODE_ENV=development` only).<br>2. **No address routes** (`/auth/addresses/*` expected by `client/`).<br>3. `updateProfile` has no Zod/express-validator schema.<br>4. `authenticateUser`/`authenticateAdmin` only read `Authorization: Bearer`, ignoring cookies set by `auth.ts`. |
| `/api/products` | `GET /`, `/featured`, `/categories`, `/:id`; Admin `POST /`, `PUT /:id`, `DELETE /:id`, `PATCH /:id/toggle` | Solid CRUD & text search. **Missing:** no image upload endpoint (`services/cloudinary.ts` is unused). |
| `/api/cart` | `GET /`, `POST /`, `PUT /:itemId`, `DELETE /:itemId`, `DELETE /` | Uses `variant.price.regular` (ignores `sale` price). Requires auth (no guest merge endpoint). |
| `/api/orders` | Razorpay create/verify, `POST /`, `GET /`, `GET /:id`, `DELETE /:id`; Admin `/admin/stats`, `/admin`, `/admin/:id`, `/admin/:id/status`, `/admin/:id/verify`, `DELETE /admin/:id` | 1. **Critical Route Shadowing:** `GET /:id` is registered *before* `GET /admin`, so `GET /api/orders/admin` is intercepted by `GET /:id` (`authenticateUser` + `isMongoId()`).<br>2. **Multi-item stock bug:** `verifyPayment` only calls `confirmStockDeduction` for `order.items[0]`.<br>3. **Pricing ignored:** `placeOrder` uses `price.regular` only and hardcodes `discount=0`, `deliveryCharge=0`, `tax=0`.<br>4. **No Razorpay webhook** route mounted (`verifyWebhookSignature` unused).<br>5. **Client-supplied amount:** `createRazorpayOrderForCheckout` accepts `amount` from client without recomputing from cart/items. |
| `/api/inventory` | `GET /`, `/low-stock`, `/:productId/:variantId`, `/movements/:productId/:variantId`, `POST /adjust`, `POST /initialize` | 1. `reserveStock` checks `available >= quantity` instead of `(available - reserved) >= quantity`.<br>2. `reserveStock` & `confirmStockDeduction` pass `orderNumber` string (e.g. `MB261220...`) into `new Types.ObjectId(orderId)`, which throws `BSONError`.<br>3. `getStockLevels` calls `.populate('variantId')` on an embedded subdocument (no-op). |
| `/api/settings` | `GET /public`, `GET /admin`, `PUT /`, `PUT /delivery`, `PUT /pickup`, `PATCH /maintenance` | **Critical Secret Exposure:** `GET /api/settings/admin` returns the raw `ShopSettings` doc including `razorpay.keySecret`, `webhookSecret`, `cloudinary.apiSecret`, and `gemini.apiKey`. |
| `/api/admin/users` | CRUD for `AdminUser` | Self-demotion and self-deactivation guards exist. **Missing:** no admin endpoints to manage customer accounts (`UserModel`). |
| `/api/offers` | Public `/`, `/coupons`; Admin CRUD for offers & coupons | Implemented, **but** coupons/offers are not applied in `placeOrder`. |
| `/api/notifications` | `GET /`, `PUT /:id/read`, `PUT /read-all`, `DELETE /:id`; Admin `POST /`, `POST /broadcast` | In-DB notifications only; no push notification (FCM/Expo) or automatic triggers on order status change. |
| `/api/reviews` | Product reviews CRUD + admin moderation | Implemented. |
| `/api/ai` | `POST /`, `GET /recommendations`, `GET /status`, session endpoints | Uses `gemini-1.5-flash` with `ta`/`en` prompts. Note: global `sanitizeBody` strips quotes/brackets from user prompts. |

---

## 4. Middleware & Error Handling
- `errorHandler.ts`: Handles `ZodError`, `AppError`, Mongoose `ValidationError`/`CastError`, duplicate keys (`11000`), and JWT errors cleanly. Hides stack traces and internal messages when `NODE_ENV !== 'development'`.
- `validation.ts`: `sanitizeBody` strips `[<>\"'&]` globally on all `req.body` strings (risk of corrupting passwords, URLs, and AI prompts; does not recurse into objects inside arrays).
- `env.ts`: Provides hardcoded fallback strings for `jwtSecret` and `jwtRefreshSecret` instead of failing fast in production.
