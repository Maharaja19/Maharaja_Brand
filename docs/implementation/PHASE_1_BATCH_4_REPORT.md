# Phase 1, Batch 4 Report — Order Management, Staff Operations & Business Workflows

**Date:** 2026-12-21
**Git Checkpoint:** `66e76ce` (uncommitted Batch 4 changes)
**Authoritative Baseline:** `docs/requirements/BRD.md`, `docs/requirements/SRS.md` (both unchanged)

## 1. Features Implemented

- **Multi-channel order sources:** Added `source` (`WEBSITE`, `WHATSAPP`, `PHONE_CALL`, `WALK_IN`, defaulting to `WEBSITE`), strictly separated from `createdBy` (`customer` vs `admin`) and `updatedBy`.
- **Staff-created orders (`POST /api/orders/admin`):** Links to existing customer or creates an unverified shop customer (`createdByShop: true, isVerified: false`). Validates items, wholesale packaging, and server-side pricing in integer paise.
- **Order item editing (`PATCH /api/orders/admin/:id/items`):** Preserves wholesale packaging and performs atomic transactional release/reserve swap using edit-scoped `InventoryMovementModel` records (avoiding idempotency key collision with `createOrder`). Locked after `preparing` or `paymentVerified`.
- **Manual charges & discounts (`PATCH /api/orders/admin/:id/charges`):** Staff can assign delivery charges and discounts; server recalculates `total` in integer paise.
- **Operational notes (`POST /api/orders/admin/:id/notes`):** Appends timestamped staff remarks to `order.notes[]`.
- **Offline/manual payment recording (`POST /api/orders/admin/:id/payment`):** Appends to `order.paymentRecords[]`, idempotent by `reference`; transitions `paymentStatus` to `paid` once cumulative payments cover total.
- **Admin order filtering & sorting (`GET /api/orders/admin`):** Added `source`, `deliveryType`, `search`, `sortBy`, `sortOrder` filters alongside existing pagination.
- **Pickup confirmation fix:** `confirmOrder` skips `addressVerified` requirement when `deliveryType === 'pickup'`.
- **Family/staff RBAC:** Added `APPROVED_ROLE_PERMISSIONS` (`server/src/config/roles.ts`) aligned to `BRD §6.1` / `BD-11`, added `requireOwner` (`super-admin` only) on `/api/admin/users` write routes, and moved per-action permission checks into `POST /api/orders/admin/:id/verify`.

## 2. Files Created and Modified

**Created:**
- `server/src/config/roles.ts`
- `server/src/test/batch4.orders-operations.test.ts`
- `docs/implementation/PHASE_1_BATCH_4_REPORT.md`

**Modified:**
- `server/src/middleware/auth.ts` (`requireOwner`)
- `server/src/routes/adminUsers.ts` (`asyncHandler`, `requireOwner` on writes)
- `server/src/controllers/adminUsers.ts` (`APPROVED_ROLE_PERMISSIONS`)
- `server/src/models/Order.ts` (`OrderSource`, `IOrderActor`, `IOrderNote`, `IPaymentRecord`)
- `server/src/utils/converters.ts` (forward new optional order fields)
- `server/src/validators/schemas.ts` (new Batch 4 Zod schemas)
- `server/src/services/order.ts` (source/actor/note/payment persistence, pickup confirm, expanded `getOrders` filters)
- `server/src/controllers/orders.ts` (new admin order handlers, per-action verify permissions, `deliveryType`/`sortOrder` narrowing)
- `server/src/routes/orders.ts` (wired new admin order routes, removed hardcoded `orders:verify-payment` middleware on `/verify`)
- `docs/api/API_SPECIFICATION.md`
- `docs/security/SECURITY_AUDIT.md`
- `docs/testing/TEST_REPORT.md`

## 3. Role-Permission Matrix (`APPROVED_ROLE_PERMISSIONS`)

| Role | Mapped Persona | Key Permissions | Restrictions |
|------|----------------|-----------------|--------------|
| `super-admin` | Father (Owner) | Full permissions including `users:read/write`, `settings:read/write`, `reports:read`, `analytics:read` | Full access including staff/family account management (`requireOwner`) |
| `admin` | Brother (Co-owner) | Same operational permissions as Father | Blocked (`403 OWNER_ONLY`) from `POST/PUT/DELETE/reset-password` on `/api/admin/users` |
| `manager` | Mother (Operations) | `products:read`, `orders:read/write`, `orders:contact-customer`, `orders:verify-address`, `orders:dispatch`, `orders:deliver`, `inventory:read/write`, `reports:read`, `analytics:read` | No product/price edits, payment verification, cancellation, customer management, or settings |
| `staff` | Narrow staff | `products:read`, `orders:read`, `orders:contact-customer`, `orders:verify-address`, `orders:dispatch`, `orders:deliver`, `inventory:read` | No writes to products, inventory, payments, users, or settings |

## 4. Order-Source and Audit History

- `source`: Channel (`WEBSITE`, `WHATSAPP`, `PHONE_CALL`, `WALK_IN`).
- `createdBy`: Authenticated actor (`{ type: 'customer' | 'admin', id, name? }`). A `WHATSAPP` order entered by Father retains `source: 'WHATSAPP'` and records Father in `createdBy`.
- `updatedBy`: Last actor who modified the order.
- `notes[]`: Operational remarks with author and timestamp.
- `paymentRecords[]`: Manual/offline payment records with reference, method, amount, and recordedBy.

## 5. Payment and Inventory Integration

- Existing Batch 1 payment transactions and Batch 3 wholesale packaging/weight-based stock logic are preserved.
- Editing items on an eligible order atomically releases prior reservations and reserves new quantities using edit-scoped movement keys.
- Offline payment recording is idempotent by `reference` and updates `paymentStatus` when fully paid.
- Cancellation continues to release reserved stock idempotently.

## 6. Final Review Fixes & Test Validation

Additional gaps identified and fixed during Batch 4 Final Review:
- **`GET /api/admin/users/permissions`:** Switched from legacy `ROLE_PERMISSIONS` to `APPROVED_ROLE_PERMISSIONS` (`server/src/controllers/adminUsers.ts`).
- **Customer modification request & approval (`FR-CHANGE-002..005`, P0):** Added `POST /api/orders/:id/modification-request` (customer-owned, preserves `previousSubtotal`/`previousTotal`, no auto-mutation) and `PATCH /api/orders/admin/:id/modification-requests/:requestId` (`orders:write`, atomic pending-state guard, records `resolvedBy`/`resolvedAt`/`resolutionNote`, `updatedBy`, and timeline entry; rejects double-resolve and disallowed statuses).
- **Cart sale price & wholesale packaging (`FR-CART-001..004`, `FR-QTY-001..011`, P0):** `getCart` now uses `variant.price.sale ?? variant.price.regular`; `addToCart` accepts and validates optional `packaging` via `validatePackagingBreakdown` and persists it on `CartItemData`.
- **Additional regression tests:** Added 3 tests in `server/src/test/batch4.orders-operations.test.ts` (permissions endpoint + customer blocked from staff order endpoints, modification request submit/ownership/approval/double-resolve, cart sale price & packaging validation).

Final validation after last source change:
- `git diff --check`: **PASSED** (exit `0`)
- `npx --workspace=server tsc --noEmit`: **PASSED** (exit `0`)
- `npm run build --workspace=server`: **PASSED** (exit `0`)
- Full server Vitest suite (`MongoMemoryReplSet` using local `mongod.exe`): **8/8 test files, 84/84 tests PASSED** (`84.91s`).
  - `batch4.orders-operations.test.ts`: **6/6 PASSED**.
  - `orders.test.ts` (17), `batch1.regression.test.ts` (8), `batch2.auth.test.ts` (7), `batch3.products-inventory.test.ts` (5), `auth.test.ts` (12), `products.test.ts` (12), `cart.test.ts` (17).
- `docs/requirements/BRD.md` and `docs/requirements/SRS.md`: **unchanged**.

## 7. Remaining Phase 1 Requirements & External Dependencies

| Item | Requirement | Planned Batch / Blocker |
|------|-------------|-------------------------|
| Live SMS/DLT OTP delivery | `FR-AUTH-001..005` | External dependency (provider credentials; returns `503 SMS_NOT_CONFIGURED`) |
| Cloudinary multipart image upload route | `FR-PROD-005` | External dependency (credentials & upload verification) |
| Razorpay webhook route + raw-body HMAC verification | `FR-PAY-003`, `NFR-SEC-007` | Phase 1, Batch 5 (Payments/Webhooks & Notifications) |
| Production fail-fast env check for missing JWT secrets | `NFR-SEC-009` | Phase 1, Batch 5 (Production Hardening) |
| Per-endpoint rate limiters from `shared/src/constants.ts` | `NFR-SEC-005` | Phase 1, Batch 5 (Production Hardening) |
| Dedicated audit log collection for product/price/role/refund mutations | `SRS §10` | Phase 1, Batch 5 (Production Hardening) |
| Hardcoded contact PII cleanup in `shared/src/constants.ts` / `client/` | Privacy hygiene (`SECURITY_AUDIT.md`) | Follow-up `shared/` + `client/` cleanup batch (out of Batch 4 server-only scope) |
