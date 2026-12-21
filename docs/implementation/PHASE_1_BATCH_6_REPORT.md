# Phase 1, Batch 6 Report — Customer Frontend, Admin/Staff Portal & PII Cleanup

**Date:** 2026-12-21
**Git Checkpoint:** `c7f5683` (`feat: harden payments and add security audit logging`, uncommitted Batch 6 changes)
**Authoritative Baseline:** `docs/requirements/BRD.md`, `docs/requirements/SRS.md` (both unchanged)

## 1. Architecture Note (`admin/` vs `/admin/*`)

The `admin/` directory in the repository is empty and not registered in root `package.json` `workspaces`. To preserve zero new dependency downloads and single-build stability while keeping auth completely isolated:
- The Admin/Staff Portal is mounted under `/admin/*` inside `client/src/pages/admin/`.
- It uses its own isolated Zustand store (`admin-auth-storage`) and axios client (`adminApi.ts`), completely separated from customer `auth-storage`.
- All customer `Header`/`Footer`/`CartDrawer` chrome is hidden on `/admin/*` routes.

## 2. Requirements-to-Screen Traceability

| Workflow / Requirement | Screen / Module | Status |
|------------------------|-----------------|--------|
| Customer OTP login (`FR-AUTH-001..005`) | `/login` (`Login.tsx`) | Wired (live SMS blocked by provider credentials) |
| Profile & address CRUD (`FR-ADDR-001..004`) | `/profile` (`Profile.tsx`) | Repaired broken imports, Cyrillic typo, duplicate JSX prop, removed hardcoded phone |
| Product listing & detail (`FR-PROD-*`) | `/`, `/products`, `/products/:id` | Repaired broken imports, wired public shop settings |
| Wholesale packaging & cart (`FR-CART-*`, `FR-QTY-*`) | `cartStore.tsx`, `productService.validatePackaging` | Sale price calculation fixed; packaging payload passed to cart & checkout |
| Checkout & server-authoritative Razorpay (`FR-PAY-008`) | `/checkout` (`Checkout.tsx`) | Rewritten cleanly (fixed syntax error, removed hardcoded PII, never sends client `amount`) |
| Order tracking & modification requests (`FR-CHANGE-002..005`) | `/orders/:id` (`OrderDetail.tsx`) | Repaired broken imports/typos, added modification request submit & status history |
| Admin/staff login & RBAC (`FR-RBAC-001..008`) | `/admin/login`, `AdminLayout.tsx` | Role-aware navigation (`super-admin`, `admin`, `manager`, `staff`), separate JWT store |
| Admin dashboard & alerts | `/admin` (`AdminDashboard.tsx`) | Order stats + low-stock alert count |
| Order operations & modification approvals | `/admin/orders` (`AdminOrders.tsx`) | Staff-created WhatsApp/phone/walk-in orders (customer search/creation, variant & wholesale packaging), edit order items, manual charges/discounts, notes, offline payment recording, status updates, payment/status histories, per-action verify buttons, approve/reject modification requests |
| Product management | `/admin/products` (`AdminProducts.tsx`) | Product listing, variants/prices, activate/deactivate (`products:write`) |
| Inventory management | `/admin/inventory` (`AdminInventory.tsx`) | Stock levels, low-stock filter, quick adjust (`inventory:write`) |
| Customer directory & unverified indicator | `/admin/customers` (`AdminCustomers.tsx`) | Search + `Verified`/`Unverified`/`Staff Created` badges |
| Owner-only staff accounts | `/admin/staff` (`AdminStaff.tsx`) | Gated by `OwnerOnlyRoute` + backend `requireOwner` |
| Owner-only read-only audit logs (`SRS §10`) | `/admin/audit` (`AdminAudit.tsx`) | Gated by `OwnerOnlyRoute` + backend `requireOwner` |

## 3. Shared/Client PII Cleanup (Sub-batch 6C)

Removed all hardcoded owner phone, email, and street address literals from:
- `shared/src/constants.ts` (`DEFAULT_SHOP_SETTINGS` → neutral empty strings)
- `client/src/components/layout/Footer.tsx` (now reads `useShopSettingsStore` / `GET /api/settings/public`)
- `client/src/components/layout/Header.tsx` (call link shown only when configured; fixed Cyrillic typo)
- `client/src/pages/Home.tsx` (contact cards/hero read `useShopSettingsStore` with safe fallback)
- `client/src/pages/Profile.tsx` (removed hardcoded `SHOP_INFO.phone`)
- `client/src/pages/auth/Login.tsx` (removed prefilled owner phone number & placeholder)
- `client/src/pages/Checkout.tsx` (pickup address reads `useShopSettingsStore`)

Post-cleanup recursive scan across `shared/src` and `client/src` for hardcoded owner phone/email/address returned **0 matches**.

## 4. Files Created and Modified

**Created:**
- `client/src/vite-env.d.ts`
- `client/src/services/settingsService.ts`
- `client/src/store/shopSettingsStore.ts`
- `client/src/store/adminAuthStore.ts`
- `client/src/services/adminApi.ts`
- `client/src/services/adminService.ts`
- `client/src/pages/admin/AdminLogin.tsx`
- `client/src/pages/admin/AdminLayout.tsx`
- `client/src/pages/admin/AdminDashboard.tsx`
- `client/src/pages/admin/AdminOrders.tsx`
- `client/src/pages/admin/AdminProducts.tsx`
- `client/src/pages/admin/AdminInventory.tsx`
- `client/src/pages/admin/AdminCustomers.tsx`
- `client/src/pages/admin/AdminStaff.tsx`
- `client/src/pages/admin/AdminAudit.tsx`
- `docs/implementation/PHASE_1_BATCH_6_REPORT.md`

**Modified:**
- `shared/src/constants.ts`
- `client/src/App.tsx`, `client/src/main.tsx`
- `client/src/components/layout/Footer.tsx`, `client/src/components/layout/Header.tsx`
- `client/src/services/orderService.ts`, `client/src/services/productService.ts`
- `client/src/store/cartStore.tsx`
- `client/src/pages/Home.tsx`, `client/src/pages/Checkout.tsx`, `client/src/pages/OrderDetail.tsx`, `client/src/pages/Profile.tsx`, `client/src/pages/auth/Login.tsx`
- Plus relative-import fixes (`../../` → `../`) in `AIAssistant.tsx`, `Cart.tsx`, `Orders.tsx`, `ProductDetail.tsx`, `Products.tsx`.
- `docs/testing/TEST_REPORT.md`

## 5. Validation Results

- `npm run build --workspace=shared` → **PASSED** (exit `0`).
- `npm run build --workspace=server` → **PASSED** (exit `0`).
- `npm run build --workspace=client` (`tsc && vite build`) → **PASSED** (exit `0`; **224 → 0** TypeScript errors across `client/src/`, 1,616 modules bundled).
- `npx --workspace=server vitest run --reporter=dot` → **PASSED**: `9/9` test files, `91/91` tests (`105.10s`).
- `git diff --check` → **PASSED** (exit `0`).
- Recursive PII scan (`shared/src`, `client/src`) → **0 matches**.
- `docs/requirements/BRD.md`, `docs/requirements/SRS.md`, `docs/requirements/flow.png` → **unchanged**.

## 6. External Dependencies & Remaining Limitations

- Live SMS/DLT provider credentials (`503 SMS_NOT_CONFIGURED`).
- Live Razorpay keys & webhook secret.
- Cloudinary credentials & multipart upload route.
- Shared Redis store for multi-instance rate limiting.
- No automated browser/E2E UI tests exist in `client/` (`client/package.json` has no `test` script); interactive UI rendering and live browser flows were not executed in a browser.
