# Maharaja Brands 2.0 — System Architecture

**Status:** Active Technical Baseline (Aligned with Approved `BRD.md` & `SRS.md`, 2026-12-20)  
**Authoritative Requirements:** [BRD.md](../requirements/BRD.md), [SRS.md](../requirements/SRS.md)  
**Source:** Consolidated from `project-audit/02-existing-architecture.md` and `04_TECHNICAL_FEASIBILITY_REVIEW.md`.

---

## 1. Approved Delivery Direction (Web-First)
Per `BRD §1, §4.1–4.2` and `SRS §1.2`:
- **Initial Release:** Responsive customer website (`client/`) + Shop Management Admin Portal (`admin/`) + Central Backend API (`server/`) + Shared Contracts (`shared/`).
- **Future Releases:** Native Android and iOS applications (recommended: React Native + Expo reusing `@maharaja-brands/shared`), automated WhatsApp Business Platform API, and AI-assisted features.

---

## 2. Monorepo & Technology Stack
Root `package.json` (`maharaja-brands-2.0`, Node `>=20.0.0`) manages npm workspaces: `["client", "server", "shared"]` *(note: `admin/` is currently empty and must be added to `workspaces`)*.

| Layer | Technology | Current State in Repo |
|-------|------------|-----------------------|
| **Shared (`shared/`)** | TypeScript `^5.4.0` | **Compiles cleanly.** Exports domain types, constants, and utils. Needs wholesale packaging types, 4-source enum, and Father/Mother/Brother RBAC roles. |
| **Backend (`server/`)** | Express `^4.19.2`, Mongoose `^8.3.0`, Zod `^3.22.4`, Razorpay `^2.9.4`, Cloudinary `^2.1.0`, Gemini `^0.11.0` | **Compiles (`tsc --noEmit` = 0).** Requires Phase 1 stabilization (route shadowing, inventory transactions, webhooks, SMS OTP, wholesale pricing, secret stripping). |
| **Customer Web (`client/`)** | React `^18.3.0`, Vite `^5.2.0`, Tailwind `^3.4.3`, Zustand `^4.5.0`, React Router `^6.23.0` | **Broken build.** `Checkout.tsx:646` syntax error, wrong `../../` imports in 9/10 pages, missing `useAuth`/`itemCount` exports. |
| **Admin Portal (`admin/`)** | Planned React + Vite + Tailwind | **Empty directory (0 files).** Must be built for Father, Mother, and Brother workflows. |

---

## 3. Architectural Constraints & Decisions
1. **Central Multi-Channel Backend:** All 4 order sources (`WEBSITE`, `WHATSAPP`, `PHONE_CALL`, `WALK_IN`) and shop-assisted customer records must persist in one MongoDB database (`FR-ORD-001`, `FR-AUTH-006..008`).
2. **MongoDB Replica Set Required:** `server/src/services/inventory.ts` uses `session.withTransaction(...)`; production and staging must run on a replica-set-capable MongoDB deployment (e.g., MongoDB Atlas).
3. **Server-Side Financial Authority:** All line totals, packaging conversions, manual delivery charges, and Razorpay payment amounts must be computed and verified server-side using safe integer minor units (paise) or strict decimal rounding (`SRS §9.2`).
4. **External Integrations:**
   - **OTP/SMS:** Provider selection + Indian DLT registration required before launch.
   - **Payments:** Razorpay server-side verification + `/api/orders/razorpay/webhook` idempotency.
   - **WhatsApp:** Consumer WhatsApp Business app does not expose an API; start with manual `WHATSAPP` order intake in `admin/` and evaluate Meta Cloud API / BSP separately.
   - **Media:** Wire `services/cloudinary.ts` to an authenticated admin upload endpoint.
