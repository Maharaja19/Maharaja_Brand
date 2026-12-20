> **Historical Audit Record (2026-12-20):** Preserved as-is from the pre-approval codebase audit. The authoritative requirements baseline is now [BRD.md](../requirements/BRD.md) and [SRS.md](../requirements/SRS.md) (Responsive Web first, Wholesale packaging, 4 order channels, Father/Mother/Brother RBAC). Technical claims requiring fresh verification are tracked in [02_DOCUMENTATION_CONSISTENCY_REPORT.md](../documentation-governance/02_DOCUMENTATION_CONSISTENCY_REPORT.md).

# 05 â€” Admin Portal Audit (`admin/`)

## 1. Current State: **Not Implemented**
- `c:\Users\mmaha\Projects\Maharaja Brands\admin\` is a **completely empty directory** (0 files).
- `admin` is **not** included in root `package.json` `workspaces`.
- No admin UI exists for any shop operation.

---

## 2. Backend Admin API Readiness vs. Shop Operations

Although the `admin/` frontend does not exist, `server/` already exposes most admin APIsâ€”with several critical gaps that must be fixed before an Admin Portal can operate safely:

| Shop Operation | Backend Endpoint(s) | Backend Status | Notes / Gaps |
|----------------|---------------------|----------------|--------------|
| **Admin Login & RBAC** | `POST /api/auth/admin/login`, `/api/admin/users/*` | Implemented | 4 roles (`super-admin`, `admin`, `manager`, `staff`), 20 permissions. |
| **Order Listing & Stats** | `GET /api/orders/admin`, `GET /api/orders/admin/stats` | **Broken (`GET /api/orders/admin`)** | `GET /api/orders/admin` is shadowed by `GET /api/orders/:id` in `server/src/routes/orders.ts`! |
| **3-Step Order Verification** | `POST /api/orders/admin/:id/verify` | **Partially Implemented** | See `06-business-workflow-analysis.md`: permission mismatch for `staff`, status not updated on `contact-customer`/`verify-address`, multi-item stock deduction bug. |
| **Order Status Pipeline** | `PATCH /api/orders/admin/:id/status` | Implemented | Updates status and timeline. |
| **Product CRUD** | `POST/PUT/DELETE/PATCH /api/products/*` | Implemented | Supports bilingual `ta`/`en` names, descriptions, and variants. |
| **Product Image Upload** | None | **Not Implemented** | `services/cloudinary.ts` exists but has no route/controller/multer middleware. |
| **Inventory & Stock** | `GET/POST /api/inventory/*` | **Partially Implemented** | `getStockLevels` attempts `.populate('variantId')` on embedded subdocs; `reserveStock` / `confirmStockDeduction` bugs. |
| **Customer Management** | None | **Not Implemented** | No admin endpoints to list, search, view, or toggle customer (`UserModel`) accounts. |
| **Offers & Coupons** | `/api/offers/*` | Implemented (Admin CRUD) | Coupons exist in DB/API, but `placeOrder` does not apply discounts/coupons. |
| **Shop Settings** | `GET/PUT /api/settings/*` | **Security Defect** | `GET /api/settings/admin` returns raw `razorpay.keySecret`, `webhookSecret`, `cloudinary.apiSecret`, and `gemini.apiKey`. |
| **Reports & Analytics** | `GET /api/orders/admin/stats` only | **Minimal** | Basic order stats only; no revenue/category/daily sales export or reports. |

---

## 3. Conclusion
The shop owner currently **cannot** use any UI to manage products, upload photos, verify payments, contact customers, confirm orders, or update delivery status. Building a lightweight, Tamil/English-friendly Admin Portal (or mobile-responsive web admin) is mandatory alongside the customer mobile app.
