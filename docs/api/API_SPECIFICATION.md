# Maharaja Brands 2.0 — API Specification

**Status:** Active Technical Reference (Pre-Phase 1 Stabilization)  
**Authoritative Requirements:** [BRD.md](../requirements/BRD.md), [SRS.md](../requirements/SRS.md)  
**Base Path:** `/api` | **Format:** JSON (`ApiResponse<T>`) | **Languages:** `ta`, `en` | **Currency:** `INR`

---

## 1. Response Envelope & Auth Transport

```typescript
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string; details?: Record<string, string> };
  meta?: { page: number; limit: number; total: number; totalPages: number };
}
```

- **Current Auth Transport (Code Reality):** `authenticateUser` and `authenticateAdmin` in `server/src/middleware/auth.ts` **only** read `Authorization: Bearer <accessToken>` headers. Although `auth.ts` sets `HttpOnly` cookies on login/refresh, middleware does not read cookies.

---

## 2. Endpoint Status Matrix

### A. Authentication & Customer Identity (`/api/auth`)
| Method | Path | Status in Code | Notes / Gaps vs. Approved `SRS` |
|--------|------|----------------|---------------------------------|
| `POST` | `/api/auth/send-otp` | **Implemented & Tested (SMS Provider Unconfigured)** | CSPRNG OTP (`crypto.randomInt`), HMAC-SHA256 hashed, 60s resend cooldown, 10-min expiry, phone normalization, rate limited (`10/15m`), **never returns OTP**. Uses `SmsProvider` abstraction; returns `503 SMS_NOT_CONFIGURED` until live SMS/DLT provider is configured. |
| `POST` | `/api/auth/verify-otp` | **Implemented & Tested** | Timing-safe hash compare, 5-attempt lockout (`429 OTP_MAX_ATTEMPTS`), expiry check, rate limited (`20/15m`), issues `tokenVersion`-bound JWTs & cookies. |
| `POST` | `/api/auth/admin/login` | **Implemented & Tested** | Admin username/email + bcrypt login, rate limited (`10/15m`). |
| `POST` | `/api/auth/refresh` | **Implemented & Tested** | Verifies `tokenVersion` before rotating access & refresh tokens. |
| `GET` | `/api/auth/me` | **Implemented & Tested** | Returns authenticated customer profile (accepts Bearer header or HttpOnly cookie). |
| `PUT` | `/api/auth/profile` | **Implemented & Tested** | Strict Zod validation (`updateProfileSchema`) and sanitized response. |
| `POST` | `/api/auth/logout` | **Implemented & Tested** | Increments `user.tokenVersion` to revoke active access/refresh tokens and clears cookies. |
| `GET/POST/PUT/DELETE` | `/api/auth/addresses`, `/:addressId`, `/:addressId/default` | **Implemented & Tested** | Full customer address CRUD with single default address and phone normalization; preserves existing `Order.deliveryAddress` snapshots (`FR-ADDR-001..004`). |
| `GET/POST` | `/api/auth/customers`, `/api/auth/customers/:id` | **Implemented & Tested** | Admin-only (`users:read` / `users:write`) staff-assisted customer creation (`createdByShop: true`, `isVerified: false`, duplicate `409`) and search (`FR-AUTH-006..009`). |

### B. Products (`/api/products`)
| Method | Path | Status in Code | Notes / Gaps vs. Approved `SRS` |
|--------|------|----------------|---------------------------------|
| `GET` | `/api/products` | **Implemented & Tested** | Paginated search, category, price, inStock, tags, sort. Public responses strip `createdBy`/`updatedBy`. |
| `GET` | `/api/products/featured` | **Implemented & Tested** | Featured active products (sanitized public fields). |
| `GET` | `/api/products/categories` | **Implemented & Tested** | Category counts. |
| `GET` | `/api/products/:id` | **Implemented & Tested** | Product detail by MongoId (sanitized public fields). |
| `POST` | `/api/products/:id/validate-packaging` | **Implemented & Tested** | Validates single/mixed wholesale packet breakdowns (`50g`, `100g`, `250g`, `500g`, etc.) against configured product options; returns exact `stockQuantityToConsume` in `stockUnit` (never packet count). |
| `POST/PUT/DELETE/PATCH` | `/api/products/*` | **Implemented & Tested** | Supports optional `sellingMethod`, `stockUnit`, `packagingOptions`; `updateProduct` initializes `StockLevelModel` for newly added variants. |
| `GET` | `/api/products/images/status` | **Implemented & Tested** | Admin-only (`products:write`); reports `{ provider: 'cloudinary', configured: boolean }` with no secrets exposed. |
| `POST` | `/api/products/:id/images` | **Not Implemented (Credentials Pending)** | `services/cloudinary.ts` upload helpers exist, but no multipart upload route is mounted until Cloudinary credentials are configured and verified. |

### C. Cart (`/api/cart`)
| Method | Path | Status in Code | Notes / Gaps vs. Approved `SRS` |
|--------|------|----------------|---------------------------------|
| `GET/POST/PUT/DELETE` | `/api/cart/*` | **Incomplete** | Uses `variant.price.regular` (ignores `sale` price); lacks wholesale packet-sum validation (`FR-QTY-001..011`) and guest cart merge. |

### D. Orders & Payments (`/api/orders`)
| Method | Path | Status in Code | Notes / Gaps vs. Approved `SRS` |
|--------|------|----------------|---------------------------------|
| `POST` | `/api/orders/razorpay/create` | **Fixed in Code (Unverified)** | Computes total server-side from `items` (`sale ?? regular` in integer paise) or owned `orderId`; rejects requests without `items`/`orderId` and ignores client `amount` (`FR-PAY-008`). |
| `POST` | `/api/orders/razorpay/verify` | **Fixed in Code (Unverified)** | Verifies HMAC signature **and** order ownership (`order.userId === req.user.id`); lacks webhook backup. |
| `POST` | `/api/orders/razorpay/webhook` | **Implemented & Tested (Batch 5)** | Mounted in `server/src/index.ts` **before** `express.json()` and `sanitizeBody` using `express.raw({ type: 'application/json', limit: '2mb' })`. Constant-time HMAC-SHA256 verification (`x-razorpay-signature`), idempotent via `WebhookEventModel`, validates `notes.orderId` association and integer-paise amount, protected by `webhookRateLimiter` (exempt from user global limiter). |
| `POST` | `/api/orders` | **Partially Fixed (Unverified)** | Uses `sale ?? regular` price and integer paise via `calculateOrderPricing`; still hardcodes `discount=0`, `deliveryCharge=0`, `tax=0` and lacks `source` (`FR-ORD-001`). |
| `GET` | `/api/orders` / `/:id` / `DELETE /:id` | **Updated (Unverified)** | `cancelOrder` is now idempotent and prevents duplicate stock release. |
| `GET` | `/api/orders/admin` | **Implemented & Tested (Batch 4)** | Moved `/admin/*` routes above `/:id`; supports `status`, `paymentStatus`, `source`, `deliveryType`, `search`, `userId`, `dateFrom`, `dateTo`, `sortBy`, `sortOrder`, `page`, `limit`. |
| `POST` | `/api/orders/admin` | **Implemented & Tested (Batch 4)** | Staff-created order (`orders:write`) for `WEBSITE`, `WHATSAPP`, `PHONE_CALL`, or `WALK_IN`. Links existing customer or creates unverified shop customer (`createdByShop: true, isVerified: false`). Records `source` separately from `createdBy` (`type: 'admin'`). |
| `PATCH` | `/api/orders/admin/:id/charges` | **Implemented & Tested (Batch 4)** | Manual delivery charge and discount update (`orders:write`); server recalculates `total` in integer paise. |
| `PATCH` | `/api/orders/admin/:id/items` | **Implemented & Tested (Batch 4)** | Edit order items with wholesale packaging preserved and atomic inventory reservation swap (`orders:write`). Locked once `preparing` or `paymentVerified`. |
| `POST` | `/api/orders/admin/:id/notes` | **Implemented & Tested (Batch 4)** | Append operational remark to `order.notes[]` (`orders:write`). |
| `POST` | `/api/orders/admin/:id/payment` | **Implemented & Tested (Batch 4)** | Record offline/manual payment in `paymentRecords[]` (`orders:verify-payment`), idempotent by `reference`; sets `paymentStatus: 'paid'` when cumulative paid covers total. |
| `GET` | `/api/orders/admin/stats` | **Implemented (Unverified)** | Basic order stats. |
| `POST` | `/api/orders/admin/:id/verify` | **Implemented & Tested (Batch 4)** | Enforces per-action permissions (`orders:verify-payment`, `orders:contact-customer`, `orders:verify-address`, `orders:confirm`). Pickup orders skip `addressVerified` requirement on confirm. `verifyPayment` is idempotent and deducts stock for all items transactionally. |
| `PATCH / DELETE` | `/api/orders/admin/:id/status`, `/admin/:id` | **Implemented & Tested** | Fixed duplicate `$set` bug in `updateOrderStatus`, added transition validation, and made `cancelOrder` idempotent. |
| `POST` | `/api/orders/:id/modification-request` | **Planned (Phase 1)** | Required by `FR-CHANGE-001..005`. |

### E. Inventory, Settings, Offers, Notifications, Reviews, Admin Users, AI
- **Inventory (`/api/inventory/*`):** **Fixed & Tested (Batch 3)** — `StockLevelModel` is the authoritative inventory source; `adjustStock` and `confirmStockDeduction` both sync `ProductModel.variants.$.stock` transactionally, prevent deductions below `reserved` (no negative unreserved stock), prevent duplicate movements when `referenceType`/`referenceId` match, and `syncStockFromVariants` uses `_id` safely on `.lean()`. No-op `.populate('variantId')` removed.
- **Settings (`/api/settings/*`):** **Fixed in Code (Unverified)** — `GET /public` returns public shop settings; `GET /` and `PUT /` now pass through `sanitizeAdminSettings()` to strip all Razorpay/Cloudinary/Gemini secrets (`NFR-SEC-002`).
- **Admin Users (`/api/admin/users/*`):** **Implemented & Tested (Batch 4)** — `APPROVED_ROLE_PERMISSIONS` (`server/src/config/roles.ts`) maps `super-admin` (Father), `admin` (Brother), `manager` (Mother), and `staff` to `BRD §6.1` / `BD-11`. Write routes (`POST /`, `PUT /:id`, `DELETE /:id`, `POST /:id/reset-password`) require `requireOwner` (`super-admin` only, returns `403 OWNER_ONLY`).
- **Audit Logs (`/api/audit`):** **Implemented & Tested (Batch 5)** — Read-only `GET /api/audit` restricted to Father (`super-admin`) via `requireOwner` (`SRS §10`, `NFR-SEC-008`). No mutation endpoints exist. Metadata recursively strips secrets/passwords/OTPs/tokens/signatures.
