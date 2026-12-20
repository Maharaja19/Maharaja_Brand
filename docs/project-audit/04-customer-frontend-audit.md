> **Historical Audit Record (2026-12-20):** Preserved as-is from the pre-approval codebase audit. The authoritative requirements baseline is now [BRD.md](../requirements/BRD.md) and [SRS.md](../requirements/SRS.md) (Responsive Web first, Wholesale packaging, 4 order channels, Father/Mother/Brother RBAC). Technical claims requiring fresh verification are tracked in [02_DOCUMENTATION_CONSISTENCY_REPORT.md](../documentation-governance/02_DOCUMENTATION_CONSISTENCY_REPORT.md).

# 04 â€” Customer Frontend Audit (`client/`)

## 1. Overview & Build Status
- **Stack:** React 18.3, Vite 5.2, React Router 6.23, Zustand 4.5, Axios 1.7, Tailwind CSS 3.4, Lucide React.
- **TypeScript / Build Status:** **BROKEN.**
  - `npx --workspace=client tsc --noEmit` exits with code **2**.
  - Immediate parse failure in `client/src/pages/Checkout.tsx:646` (`error TS1005: ')' expected`, `TS1109`, `TS1128`) due to an extra closing parenthesis `)` in `DetailsStep`.
  - Because `tsc` aborts on parse error, full type-checking of the remaining files is blocked until `Checkout.tsx` is fixed.

---

## 2. Critical & High-Severity Findings

### A. Broken Relative Imports Across 9 of 10 Pages
All pages directly under `client/src/pages/` import from `../../services/...`, `../../store/...`, and `../../lib/...` instead of `../services/...`, `../store/...`, `../lib/...`:
- `AIAssistant.tsx`
- `Cart.tsx`
- `Checkout.tsx`
- `Home.tsx`
- `OrderDetail.tsx`
- `Orders.tsx`
- `ProductDetail.tsx`
- `Products.tsx`
- `Profile.tsx`

Only `client/src/pages/auth/Login.tsx` (which is 2 directories deep) has valid `../../` paths.

### B. `App.tsx` Imports Non-Existent `useAuth`
- `client/src/App.tsx:7` imports `{ useAuth } from './store/authStore.tsx'`.
- `client/src/store/authStore.tsx` exports `useAuthStore` and `AuthProvider`, **not** `useAuth`.

### C. Disconnected Address Management (`authStore.tsx`)
`useAuthStore` calls:
- `POST /auth/addresses`
- `PUT /auth/addresses/:id`
- `DELETE /auth/addresses/:id`
- `PUT /auth/addresses/:id/default`
None of these endpoints exist in `server/src/routes/auth.ts`.

### D. Cart Contract Mismatch & Missing Guest Cart (`cartStore.tsx`, `Header.tsx`)
- `Header.tsx:48` destructures `itemCount` from `useCartStore()`, which does not exist on `CartState` (it defines `getItemCount()`).
- `cartStore.tsx` `getSubtotal()` reads `item.variant?.price?.regular?.amount`, whereas `GET /api/cart` returns `unitPrice: { amount, currency }` directly on each item (not `item.variant`).
- `cartStore.tsx` requires authentication (`GET /api/cart`); unauthenticated visitors cannot maintain a local/guest cart before logging in.
- `ProductCard.tsx` renders an "Add" `<Button>` inside a `<Link to="/products/:id">` with no `onClick` handler (it only navigates).

### E. UI / Localization & Hardcoding Issues
- `Home.tsx` renders raw HTML string `'<span class="block text-secondary">...'` as literal text inside JSX `<h1>`.
- `Home.tsx` and `Login.tsx` hardcode `SHOP_INFO` instead of fetching `/api/settings/public`.
- `Login.tsx` displays `demoNotice: 'Demo: Any 6-digit OTP accepted'`, which does not match backend OTP validation.
- `notificationService.ts` is implemented in `client/src/services/` but never imported or used in any UI component.
- `Checkout.tsx` passes `multiline` and `rows={2}` to `<Input>`, and has Razorpay integration gaps if `window.Razorpay` script is not loaded.

---

## 3. Module Status Summary

| Module | Status | Notes |
|--------|--------|-------|
| Routing & App Shell (`App.tsx`, `Header.tsx`) | **Broken** | `useAuth` missing export, `itemCount` missing on `useCartStore`. |
| Authentication (`Login.tsx`, `authStore.tsx`) | **Partially Implemented** | OTP flow wired, but address APIs missing on backend and demo notice misleading. |
| Home & Product Catalogue (`Home.tsx`, `Products.tsx`, `ProductDetail.tsx`) | **Broken** | Wrong relative imports; `Home.tsx` has literal HTML in JSX and hardcoded shop info. |
| Cart (`Cart.tsx`, `CartDrawer.tsx`, `cartStore.tsx`) | **Broken** | Wrong relative imports; subtotal/item shape mismatch with backend; no guest cart. |
| Checkout & Razorpay (`Checkout.tsx`) | **Broken** | Syntax error at line 646; wrong relative imports; hardcoded `DELIVERY_CHARGE = 0`. |
| Orders & Tracking (`Orders.tsx`, `OrderDetail.tsx`) | **Broken** | Wrong relative imports; polling/live tracking not implemented. |
| Profile & Addresses (`Profile.tsx`) | **Broken** | Wrong relative imports; backend `/auth/addresses` routes do not exist. |
| Language Switching (`languageStore.ts`) | **Implemented (Unverified)** | Zustand store persists `ta`/`en`, default `ta`. |
| Notifications (`notificationService.ts`) | **Not Implemented (UI)** | Service exists; no UI bell/inbox. |
| AI Assistant (`AIAssistant.tsx`) | **Broken** | Wrong relative imports; backend Gemini key required. |
