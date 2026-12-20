# Maharaja Brands 2.0 — Business Requirements Document (Revised Draft v1.1)

**Document ID:** MB2-BRD-001  
**Version:** 1.1 — Draft Baseline (Reconciled with Repository Audit)  
**Status:** **DRAFT — NOT APPROVED (Awaiting Business Owner Sign-Off)**  
**Base Document:** `docs/requirements/BRD.md` (v1.0, backed up at `docs/requirements/backup/BRD.v1.0.bak.md`)  
**Related:** `docs/requirements/finalization/01_REQUIREMENTS_GAP_ANALYSIS.md`, `02_BUSINESS_DECISIONS_REGISTER.md`

---

## Revision Summary (v1.0 → v1.1 Draft)
This draft preserves all confirmed business rules from `BRD.md` v1.0 and applies the following baseline clarifications pending owner approval:

1. **Delivery Platform Gate (`§4.1`, `RD-01`):**
   - `BRD.md` v1.0 specifies **Responsive Website first** and Android/iOS later, whereas `docs/project-audit/` proposed **Mobile App (Expo) first**.
   - **Draft Rule:** Both channels share the same central backend API (`server/`) and `@maharaja-brands/shared`. The initial customer UI (Responsive Web vs. Expo Mobile) is gated on owner sign-off of **RD-01**. The **Admin Portal (`admin/`)** is mandatory for Phase 1/2 regardless of customer channel.
2. **Order Acceptance & Verification Alignment (`§10.1–10.2`, `RD-02`):**
   - Orders enter `PLACED` immediately (online payment verified via Razorpay webhook/signature, or `PENDING` for COD/direct payment).
   - Shopkeeper confirmation (`CONFIRMED`) records payment verification, customer contact (if required), and address verification (**skipped for `PICKUP` orders**).
3. **WhatsApp & AI Staging (`§4.1–4.2`, `§12`, `RD-03`):**
   - **MVP:** Staff-assisted `WHATSAPP` order intake in Admin Portal + click-to-WhatsApp customer support link.
   - **Post-MVP:** Automated WhatsApp Business Platform API and Gemini AI assistant (only after core operations and data are stable; AI never makes refund, payment, pricing, or rejection decisions).
4. **Profit Reporting Dependency (`§14.3`, `RD-04`):**
   - Profit/expense reports are deferred until product cost-price and expense data entry are approved and populated.
5. **Privacy & Secret Hygiene (`§16.1`):**
   - Owner/family personal names, phone numbers, emails, street addresses, and provider keys must **not** be hardcoded in `shared/` or frontend source files; they must be stored in server-side configuration / `ShopSettings`.

---

## Unresolved Items Requiring Owner Approval Before v1.1 Sign-Off
All 22 open items in `BRD.md §16.3` / `SRS.md §15` (`TBD-001` through `TBD-022`) plus **RD-01** through **RD-04** remain open. See `docs/requirements/finalization/02_BUSINESS_DECISIONS_REGISTER.md`.
