# 03 — Requirements Traceability Matrix (RTM)

Links `BRD` objectives/rules → `SRS` requirements → current repository implementation → verified status.
**Status Key:** `Verified` | `Partially Implemented` | `Broken` | `Not Implemented` | `Unverified`

| BRD Ref | SRS ID | Requirement Summary | Backend (`server/` & `shared/`) | Frontend (`client/` & `admin/`) | Verified Status |
|---------|--------|---------------------|---------------------------------|---------------------------------|-----------------|
| `BO-04`, `§7` | `FR-AUTH-001..005` | Phone OTP login, server verify, profile edit | `routes/auth.ts`, `controllers/auth.ts` (**no SMS provider**, `updateProfile` unvalidated) | `client/pages/auth/Login.tsx` (misleading demo notice) | **Partially Implemented** |
| `§7.3` | `FR-AUTH-006..009` | Shop-created customer record + OTP claim + dedupe | **Missing** (no admin customer creation or claim flow) | `admin/` empty | **Not Implemented** |
| `§5–6` | `FR-RBAC-001..008` | Individual staff accounts + Father/Mother/Brother permissions | `AdminUserModel`, `requirePermission` (roles are `super-admin/admin/manager/staff`, **not** Mother's exact scope) | `admin/` empty | **Partially Implemented** |
| `BO-01`, `§8.1` | `FR-PROD-001..004` | Bilingual `ta`/`en` product CRUD, images, active status | `ProductModel`, `routes/products.ts` (**no image upload route**) | `admin/` empty; `client/` broken imports | **Partially Implemented** |
| `§8.2–8.5` | `FR-PROD-005..008`, `FR-QTY-001..011` | Wholesale `fixed-pack`/`loose-weight`, packet-sum validation, Option B pricing | `ProductVariant` supports fixed variants only; **no loose-weight or packet-sum logic** | Not built | **Not Implemented** |
| `§4.1` | `FR-CART-001..011` | Cart, stock check, server total recalc, price/address snapshots | `CartModel`, `controllers/orders.ts` (`placeOrder` **ignores `sale` price, coupons, delivery charge**) | `cartStore.tsx` shape mismatch; `Checkout.tsx` **syntax error** | **Broken** |
| `§9.5` | `FR-ADDR-001..005` | Customer saved addresses + immutable order snapshot | `UserModel.addresses` exists, **no `/auth/addresses` API routes** | `authStore.tsx` calls missing routes | **Broken** |
| `BO-03`, `§9.1` | `FR-ORD-001..014` | 4 order sources (`WEBSITE`, `WHATSAPP`, `PHONE_CALL`, `WALK_IN`), unified view | `OrderModel` lacks `source` field; **`GET /orders/admin` shadowed by `GET /orders/:id`** | `admin/` empty; `client/Orders.tsx` broken imports | **Broken** |
| `§10.3–10.4` | `FR-CHANGE-001..010` | Order edit before confirm, modification request, cancel + stock release | User/admin cancel exists; **no modification request/approval workflow** | `admin/` empty | **Partially Implemented** |
| `BO-01` | `FR-INV-001..011` | Atomic stock reservation, release, movements, low-stock alerts | `services/inventory.ts` (**ignores `reserved` in check, passes `orderNumber` to `ObjectId()`, `items[0]` bug**) | `admin/` empty | **Broken** |
| `BO-01`, `§11` | `FR-PAY-001..010` | Razorpay server verify, webhooks, manual payment recording | `services/razorpay.ts` (**no webhook route**, client-supplied `amount`, no manual payment record API) | `Checkout.tsx` broken | **Broken** |
| `BO-07`, `§9.2–9.7` | `FR-FUL-001..009` | Delivery vs. pickup, manual delivery charge, Udangudi coverage | `ShopSettings` has delivery/pickup; **`placeOrder` hardcodes `deliveryCharge=0`**, ignores pincodes | `Checkout.tsx` broken | **Partially Implemented** |
| `§12` | `FR-WA-001..010` | WhatsApp Business ordering, linking, handoff, templates | **Not implemented** | Not implemented | **Not Implemented** |
| `§13` | `FR-NOT-001..008` | Order/payment/shop notifications (WhatsApp/SMS/Web/Push) | `NotificationModel` DB CRUD only (no triggers or external dispatch) | `notificationService.ts` unused | **Partially Implemented** |
| `BO-05`, `§14.2` | `FR-CUST-001..008` | Admin customer search, purchase history, business notes | **No admin customer management routes** | `admin/` empty | **Not Implemented** |
| `§10.5` | `FR-RET-001..005` | Return/refund request, Father decision, evidence link | `refundPayment` unused in `razorpay.ts`; no return model/routes | `admin/` empty | **Not Implemented** |
| `BO-06`, `§14.1–14.3` | `FR-REP-001..013` | Dashboard, sales, inventory, order-source, profit reports | `GET /orders/admin/stats` only | `admin/` empty | **Partially Implemented** |
| `§15` | `FR-I18N-001..005` | Tamil, English, curated Tanglish | `ta`/`en` fields in `Product`, `shared/constants.ts` (some corrupted Tamil strings) | `languageStore.ts` (`ta` default) | **Partially Implemented** |
| `NFR-SEC` | `NFR-SEC-001..012` | Secrets protection, RBAC, rate limits, webhook HMAC, audit logs | **`GET /settings/admin` leaks secrets**, hardcoded JWT fallback, global rate limit only | N/A | **Broken** |
