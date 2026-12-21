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
| `GET` | `/api/products` | **Implemented (Unverified)** | Paginated search, category, price, inStock, tags, sort. |
| `GET` | `/api/products/featured` | **Implemented (Unverified)** | Featured active products. |
| `GET` | `/api/products/categories` | **Implemented (Unverified)** | Category counts. |
| `GET` | `/api/products/:id` | **Implemented (Unverified)** | Product detail by MongoId. |
| `POST/PUT/DELETE/PATCH` | `/api/products/*` | **Incomplete (Model Gap)** | Supports fixed retail variants only; lacks `sellingMethod` (`fixed-pack` / `loose-weight` / `both`) per `FR-PROD-005..008`. |
| `POST` | `/api/products/:id/images` | **Not Implemented** | `services/cloudinary.ts` exists but no upload route/multer is wired (`SRS §5.5`). |

### C. Cart (`/api/cart`)
| Method | Path | Status in Code | Notes / Gaps vs. Approved `SRS` |
|--------|------|----------------|---------------------------------|
| `GET/POST/PUT/DELETE` | `/api/cart/*` | **Incomplete** | Uses `variant.price.regular` (ignores `sale` price); lacks wholesale packet-sum validation (`FR-QTY-001..011`) and guest cart merge. |

### D. Orders & Payments (`/api/orders`)
| Method | Path | Status in Code | Notes / Gaps vs. Approved `SRS` |
|--------|------|----------------|---------------------------------|
| `POST` | `/api/orders/razorpay/create` | **Fixed in Code (Unverified)** | Computes total server-side from `items` (`sale ?? regular` in integer paise) or owned `orderId`; rejects requests without `items`/`orderId` and ignores client `amount` (`FR-PAY-008`). |
| `POST` | `/api/orders/razorpay/verify` | **Fixed in Code (Unverified)** | Verifies HMAC signature **and** order ownership (`order.userId === req.user.id`); lacks webhook backup. |
| `POST` | `/api/orders/razorpay/webhook` | **Not Implemented** | `verifyWebhookSignature` exists in `services/razorpay.ts` but no route/rawBody parser is mounted (`FR-PAY-003, NFR-SEC-007`). |
| `POST` | `/api/orders` | **Partially Fixed (Unverified)** | Uses `sale ?? regular` price and integer paise via `calculateOrderPricing`; still hardcodes `discount=0`, `deliveryCharge=0`, `tax=0` and lacks `source` (`FR-ORD-001`). |
| `GET` | `/api/orders` / `/:id` / `DELETE /:id` | **Updated (Unverified)** | `cancelOrder` is now idempotent and prevents duplicate stock release. |
| `GET` | `/api/orders/admin` | **Fixed in Code (Unverified)** | Moved `/admin/*` routes above `/:id` in `server/src/routes/orders.ts`. |
| `GET` | `/api/orders/admin/stats` | **Implemented (Unverified)** | Basic order stats. |
| `POST` | `/api/orders/admin/:id/verify` | **Partially Fixed (Unverified)** | `verifyPayment` is now idempotent and deducts stock for **all** `order.items` in a transaction; still requires `orders:verify-payment` for all 4 actions and `addressVerified` for `pickup`. |
| `PATCH / DELETE` | `/api/orders/admin/:id/status`, `/admin/:id` | **Fixed in Code (Unverified)** | Fixed duplicate `$set` bug in `updateOrderStatus`, added transition validation, and made `cancelOrder` idempotent. |
| `POST` | `/api/orders/:id/modification-request` | **Planned (Phase 1)** | Required by `FR-CHANGE-001..005`. |

### E. Inventory, Settings, Offers, Notifications, Reviews, Admin Users, AI
- **Inventory (`/api/inventory/*`):** **Partially Fixed (Unverified)** — `reserveStock` now checks `(available - reserved) >= qty`, uses real `order._id` `ObjectId`s, adds idempotency checks, and syncs `ProductModel.variants.$.stock` on deduction; `getStockLevels` still calls `.populate('variantId')` on embedded subdocs.
- **Settings (`/api/settings/*`):** **Fixed in Code (Unverified)** — `GET /public` returns public shop settings; `GET /` and `PUT /` now pass through `sanitizeAdminSettings()` to strip all Razorpay/Cloudinary/Gemini secrets (`NFR-SEC-002`).
- **Admin Users (`/api/admin/users/*`):** Implemented, **but** `ROLE_PERMISSIONS` (`super-admin`, `admin`, `manager`, `staff`) must be mapped to approved Father/Mother/Brother roles (`BRD §6.1`).
- **Offers (`/api/offers/*`), Notifications (`/api/notifications/*`), Reviews (`/api/reviews/*`), AI (`/api/ai/*`):** Routes exist; offers are not applied in `placeOrder`, notifications have no external WhatsApp/SMS/push dispatch, and AI is post-MVP (`BRD §4.3`).
