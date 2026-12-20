# 01 — Requirements Gap Analysis

**Reviewed Baseline Documents:**
- `docs/requirements/BRD.md` (v1.0)
- `docs/requirements/SRS.md` (v1.0)
- `docs/requirements/Maharaja_Brands_Complete_Project_Report.md` (v2.0 — note: `docs/PROJECT_REPORT.md` does not exist at root `docs/`)
- `docs/project-audit/01-project-overview.md` through `12-final-recommendation.md`

---

## 1. Major Contradictions Identified

| # | Topic | `BRD.md` / `SRS.md` / `Complete_Project_Report.md` | `docs/project-audit/*` & Existing Codebase | Resolution / Recommended Baseline |
|---|-------|--------------------------------------------------|--------------------------------------------|-----------------------------------|
| **C-01** | **Initial Delivery Platform** | **Responsive Website first**; Android/iOS apps are *Future Scope* (`BRD §4.1–4.2`, `SRS §1.2`, `Report §4.1–4.2`). | **Mobile App (React Native + Expo) first**; `client/` web storefront recommended to be deferred (`Audit 07`, `Audit 12`). | **Requires Owner Confirmation.** `BRD`/`SRS`/`Report` explicitly sequence **Responsive Web + Admin Portal first**, then **Mobile (Expo)** using the same central API. Do not override `BRD`/`SRS` without owner sign-off. |
| **C-02** | **Business Model (Wholesale vs. Retail)** | **Wholesale** business: `fixed-pack`, `loose-weight`, or both (`FR-QTY-001..011`, `FR-PROD-005..008`); total weight divided into packet counts (`1kg = 20 × 50g`); packaging-dependent pricing (`Option B`). | Existing `shared/` & `server/` model **fixed retail variants** (`ProductVariant` with `size` + `price.regular`/`sale`), with no loose-weight or packet-sum validation. | **Adopt `BRD`/`SRS` Wholesale Model.** Extend `ProductVariant` / `OrderItem` schema in Phase 1/2 to support `sellingMethod` (`fixed-pack`, `loose-weight`, `both`) and packet-combination validation. |
| **C-03** | **Order Acceptance & 3-Step Verification** | `BRD §10.1–10.2`: Order is **automatically accepted** (`PLACED → CONFIRMED`) with father able to reject/modify (`SRS §3.7` marks auto-accept vs. review TBD-010). | `server/` & `Audit 06` enforce a **strict 3-step manual verification** (`payment_verified → customer_contacted → address_verified → confirmed`) before `CONFIRMED`. | **Unresolved Conflict (TBD-010).** Align `SRS` and `server/` on one state machine: either immediate `PLACED` with manual `CONFIRMED`, or 3-step verification gated only where needed. |
| **C-04** | **Delivery Charge Model** | `BRD §9.3`, `SRS FR-FUL-003`: **Father decides delivery charge manually per order** before final payable total is accepted. | `shared/DEFAULT_SHOP_SETTINGS` & `Audit 06`: Automated `delivery.charge` + `freeDeliveryAbove: ₹500` + `serviceablePincodes`. | **Adopt `BRD`/`SRS` Manual Charge + Optional Default.** Allow configurable default charge = `0` (or TBD rule) with **mandatory manual override** by Father before final payment/confirmation. |
| **C-05** | **Order Sources (4 Channels)** | `BRD §9.1`, `SRS FR-ORD-001`: Must support `WEBSITE`, `WHATSAPP`, `PHONE_CALL`, `WALK_IN` in one central system, plus shop-created customer records (`FR-AUTH-006..008`). | `server/` `OrderModel` has **no `source` field** and only supports self-service orders by authenticated `UserModel` (`userId` required). | **Adopt `BRD`/`SRS` Multi-Channel Model.** Add `source` enum and shop-assisted order/customer creation endpoints. |
| **C-06** | **Staff Roles & Permissions** | `BRD §6.1`, `SRS §2.2`: **Father** (full), **Mother** (orders, order status, inventory only), **Brother** (same operational permissions as Father; security admin TBD). | `shared/constants.ts`: Generic `super-admin`, `admin`, `manager`, `staff` roles (`manager` has `products:write`; `staff` lacks `inventory:write`). | **Adopt `BRD`/`SRS` Role Matrix.** Map `Father`/`Brother` → `owner`/`admin` and `Mother` → `operations` role (`orders:read/write`, `inventory:read/write` only). |
| **C-07** | **AI Assistant Timing** | `BRD §4.3`, `Report §27`: AI is a **later enhancement** (after reliable data exists) and must never make refund/payment/rejection decisions. | `server/` (`/api/ai`) & `client/` (`AIAssistant.tsx`) already scaffolded Gemini AI chat; `Audit 10` places it in Phase 8. | **Consistent if Deferred.** Keep `/api/ai` disabled/non-blocking for MVP; enable in later phase per `Report §27` and `Audit 10` Phase 8. |
| **C-08** | **Private Data in Source Code** | `Report Appendix A`: Explicitly forbids committing owner name, personal phone, email, or street address in public docs/source code. | `shared/src/constants.ts` & `client/` (`Home.tsx`, `Login.tsx`) hardcode owner name, phone (`9486611573`), email, and Udangudi street address. | **Security/Privacy Remediation Required.** Move private shop contact details out of hardcoded constants into `ShopSettings` DB/env configuration. |

---

## 2. Missing Requirements (Across Documents)

1. **Missing in `BRD.md` / `SRS.md`:**
   - **Customer Address API & `client/` Auth Parity:** `SRS FR-ADDR-001..005` specifies address CRUD, which is completely missing in `server/src/routes/auth.ts`.
   - **Razorpay Native / UPI Intent & Webhook Spec:** `SRS §5.3` specifies webhook verification, but `server/` lacks a `/api/orders/razorpay/webhook` route and `rawBody` handling.
   - **Product Image Upload Workflow:** `BRD §8.1` requires photo management; `server/` has `services/cloudinary.ts` but no upload API route.
   - **Existing Broken `client/` & Empty `admin/` Remediation:** `BRD`/`SRS` assume greenfield or ready web UIs without accounting for `client/` build failures (`Checkout.tsx:646`, broken imports) and empty `admin/`.
2. **Missing in `docs/project-audit/*`:**
   - **Wholesale Packaging & Packet-Count Validation** (`FR-QTY-001..011`).
   - **Shop-Assisted Customer Creation & Account Claiming** (`FR-AUTH-006..008`).
   - **Multi-Channel Order Intake** (`WHATSAPP`, `PHONE_CALL`, `WALK_IN` + `source` field).
   - **Order Modification Request & Customer Price-Approval Workflow** (`FR-CHANGE-001..005`).
   - **Cost Price & Expense Tracking** (required before `FR-REP-013` profit reports).

---

## 3. Duplicate & Outdated Findings

- **Duplicate Requirements:** `BRD §10–11`, `SRS §3.7–3.10`, and `Complete_Project_Report.md` all restate the same order/payment rules; `SRS` should be the single authoritative functional spec.
- **Outdated Claims in Legacy `docs/`:**
  - `docs/frontend-integration-readiness.md` ("Ready for Integration") is **outdated/false** (`client/` does not compile; `admin/` is empty).
  - `docs/security-audit.md` ("Per-endpoint rate limits configured", "HttpOnly cookies used for auth") is **outdated/false** (only global rate limit mounted; auth middleware ignores cookies).
  - `docs/backend-test-report.md` ("58/58 tests passing") is **unverified** in current environment (`vitest run` hung >2m23s on `mongodb-memory-server`).
