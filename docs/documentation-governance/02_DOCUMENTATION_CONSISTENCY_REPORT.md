# 02 — Documentation Consistency Report

**Audit Date:** 2026-12-20  
**Authoritative Baseline:** [BRD.md](../requirements/BRD.md) and [SRS.md](../requirements/SRS.md)

---

## 1. Contradiction Found Between Approved `BRD.md` and `SRS.md` (Reported Only — Not Edited)
- **Mother's Report Access & Brother's Account Admin (`BRD §6.1` vs. `SRS §3.2, §15`):**
  - Approved `BRD.md §6.1` resolves: Mother `View business reports = Yes` and Brother `Manage family/staff accounts and permissions = No`.
  - Approved `SRS.md §3.2` and `§15` (`TBD-006`, `TBD-007`) still state that Mother's report access and Brother's account-administration permissions are **TBD**.
  - **Action:** Per synchronization rules, neither `BRD.md` nor `SRS.md` was modified. Awaiting owner approval to update `SRS.md §3.2` and `TBD-006/007` to match `BRD.md §6.1`.

---

## 2. Supporting Document Contradictions & Outdated Claims

| Area | Supporting Document Claim | Authoritative Baseline / Code Reality |
|------|---------------------------|---------------------------------------|
| **Initial Platform** | `docs/project-audit/07, 08, 10, 12` recommend **Mobile App (Expo) first** and deferring `client/`. | `BRD §1, §4.1–4.2` & `SRS §1.2`: **Responsive Website first**; Android/iOS apps are future scope. |
| **Wholesale Model** | `docs/api-inventory.md` & `server/` model fixed retail variants only. | `BRD §8.2–8.4` & `SRS FR-PROD-005..008, FR-QTY-001..011`: Wholesale `fixed-pack`, `loose-weight`, packet-sum validation, Option B pricing. |
| **Order Sources** | `docs/api-inventory.md` & `server/` only model online `WEBSITE` orders. | `BRD §9.1` & `SRS FR-ORD-001`: Must support `WEBSITE`, `WHATSAPP`, `PHONE_CALL`, `WALK_IN` + shop-created customer records (`FR-AUTH-006..008`). |
| **Family RBAC** | `docs/api-inventory.md` & `shared/constants.ts` use `super-admin/admin/manager/staff`. | `BRD §6.1` & `SRS §2.2`: Specific Father, Mother (orders, status, inventory, reports), and Brother (operational, no user admin) roles. |
| **Frontend Readiness** | `docs/frontend-integration-readiness.md` states "✅ Ready for Integration". | **False:** `client/` fails `tsc --noEmit` (`Checkout.tsx:646`, broken `../../` imports, missing `useAuth`/`itemCount`); `admin/` is empty. |
| **Security Claims** | `docs/security-audit.md` claims per-endpoint rate limits, cookie auth, and dev-only CSP disable. | **Contradicted by code:** Only global rate limit is mounted; auth middleware ignores cookies; `GET /api/settings/admin` leaks secrets; `contentSecurityPolicy: false` is unconditional. |
| **Test Claims** | `docs/backend-test-report.md` claims 58/58 tests passing. | **Unverified:** `npm run test --workspace=server` hung >2m23s on `mongodb-memory-server` during 2026-12-20 audit. |

---

## 3. Private Information Gaps
Per `Maharaja_Brands_Complete_Project_Report.md Appendix A`, personal phone numbers, email addresses, street addresses, and provider credentials must not be stored in source control or public docs. Existing hardcoded values in `shared/src/constants.ts` and `client/` (`Home.tsx`, `Login.tsx`) remain flagged for removal during Phase 1 code remediation.
