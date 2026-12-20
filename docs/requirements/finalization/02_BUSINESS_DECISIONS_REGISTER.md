# 02 — Business Decisions Register

**Status Legend:**
- **Confirmed:** Explicitly established in `BRD.md` / `SRS.md` / `Complete_Project_Report.md`.
- **Recommended (Pending Approval):** Proposed baseline awaiting business-owner sign-off.
- **Unresolved:** Open TBD requiring owner input before implementation/launch.
- **Private Data:** Must be collected via secure config, never hardcoded in public docs/repo.

---

## 1. Confirmed Business Decisions

| ID | Decision | Source |
|----|----------|--------|
| **BD-01** | Business model is **wholesale grocery and spices** in Udangudi and nearby villages, Tamil Nadu (`INR`). | `BRD §1`, `SRS §1.2` |
| **BD-02** | **Phone number** (normalized, verified via OTP) is the primary customer identity key. | `BRD §7.1`, `SRS BR-001` |
| **BD-03** | Shop-created customer records can only be claimed/accessed after customer OTP verification. | `BRD §7.3`, `SRS BR-003` |
| **BD-04** | All 4 order sources (`WEBSITE`, `WHATSAPP`, `PHONE_CALL`, `WALK_IN`) feed one central order system. | `BRD §9.1`, `SRS BR-004/005` |
| **BD-05** | Wholesale packaging supports `fixed-pack`, `loose-weight`, or both, with **packaging-dependent pricing (Option B)**. | `BRD §8.2–8.4`, `SRS FR-PROD-005..008` |
| **BD-06** | **No universal minimum order value** at launch; Father decides order acceptance per circumstance. | `BRD §8.5`, `SRS BR-008` |
| **BD-07** | **Immutable snapshots:** Placed orders preserve price, packaging, quantity, and delivery address snapshots. | `BRD §8.6, §9.5`, `SRS BR-012/014` |
| **BD-08** | Father personally handles delivery at launch and decides delivery charges per order. | `BRD §9.2–9.3`, `SRS BR-009/022` |
| **BD-09** | Both **home delivery** and **shop pickup** are supported; GPS/map pin is **not** mandatory. | `BRD §9.2, §9.5`, `SRS BR-010` |
| **BD-10** | Payment status is strictly separate from order status; online payments require server-side verification. | `BRD §11.2–11.3`, `SRS BR-019/020` |
| **BD-11** | Father (`Murugakumar N`), Mother, and Brother must have **separate accounts** (no shared credentials). Mother's scope is orders, order status, inventory, and **viewing business reports (`Yes`)**; Brother has operational permissions **without** managing family/staff accounts (`No`). | `BRD §5–6.1`, `SRS BR-024` |
| **BD-14** | **Initial Delivery Platform:** Responsive website (`client/` + `admin/`) first; Android and iOS applications are future scope. *(Note: `BRD`/`SRS` approved as Web-first; `docs/project-audit/` Mobile-first proposal is superseded unless re-approved.)* | `BRD §1, §4.1–4.2`, `SRS §1.2` |
| **BD-15** | **Approved Governance Contacts:** Business Owner: `Murugakumar N`; Project Representative: `Maharaja M`. | `BRD Document Control` |
| **BD-12** | **Tamil and English** are required; curated Tanglish is supported where helpful. | `BRD §15`, `SRS FR-I18N-001/002` |
| **BD-13** | AI cannot make autonomous decisions on refunds, payments, prices, or order rejection. | `BRD §4.3`, `Report §27` |

---

## 2. Recommended Decisions (Awaiting Owner Approval)

| ID | Recommendation | Rationale |
|----|----------------|-----------|
| **RD-01** | **Initial Release Platform:** Confirm whether initial launch is **Responsive Web (`client/` + `admin/`)** per `BRD`/`SRS`, or **Expo Mobile App + Web Admin** per `Audit 07/12`. | Resolves **C-01** before Phase 2 UI work begins. |
| **RD-02** | **Order Acceptance State:** Use `PLACED → CONFIRMED` (manual shopkeeper confirmation, skipping `addressVerified` for `PICKUP` orders). | Aligns `BRD §10.2` with `server/` verification controls without blocking pickup orders. |
| **RD-03** | **WhatsApp MVP:** Start with staff-assisted WhatsApp order intake (`WHATSAPP` source in Admin Portal) + click-to-WhatsApp link; defer paid WhatsApp Business API automation to post-launch. | Avoids Meta Business API approval & template delays at launch. |
| **RD-04** | **Profit Reports:** Defer profit/expense reports (`FR-REP-013`) until cost-price entry is populated; launch with sales, order-source, and inventory reports. | Prevents misleading profit figures (`BRD §14.3`). |

---

## 3. Unresolved Business Decisions (Open TBDs)

- **TBD-001 / 002:** Exact serviceable villages/PIN codes, shop hours, and delivery/pickup time windows.
- **TBD-003 / 004 / 005:** Approved product catalogue, SKUs, categories, photos, loose-weight precision (`0.1kg` vs `0.25kg`), mixed-pack rules, and cost prices.
- **TBD-006 / 007:** Mother's access to reports/customer records/payments; Brother's access to security/user administration.
- **TBD-008 / 009:** Accepted direct payment modes (cash, direct UPI, bank transfer) and whether partial payment/credit is allowed.
- **TBD-010 / 011 / 012 / 013:** Auto-accept vs. manual review timing; pickup verification method; cancellation cut-off; return/refund eligibility & SLA.
- **TBD-014 / 015 / 016:** WhatsApp API provider/number migration; OTP SMS provider & fallback; notification channel priority & opt-in.
- **TBD-018 / 019 / 021 / 022:** Customer-category pricing; default language (`ta` vs `en`); privacy/terms/retention policy; target launch date & KPIs.

---

## 4. Technical Decisions (Baseline)

| ID | Decision | Status |
|----|----------|--------|
| **TD-01** | Retain and stabilize `server/` (Express + TypeScript + Mongoose) and `@maharaja-brands/shared` rather than rewriting. | Confirmed |
| **TD-02** | Deploy MongoDB on a **Replica Set** (e.g., MongoDB Atlas) so `withTransaction` atomic stock reservations work reliably. | Required |
| **TD-03** | Use integer minor units (paise) or strict server-side decimal rounding for all monetary calculations (`SRS §9.2`). | Required |
| **TD-04** | Use **React Native + Expo (EAS)** when building the mobile app (`Audit 07`), sharing `@maharaja-brands/shared`. | Recommended |

---

## 5. Private Information Requiring Secure Collection

Do **not** store in Markdown or commit to source control (remove any existing hardcoded values from `shared/src/constants.ts` and `client/`):
- Owner, Mother, and Brother full names, personal mobile numbers, and login credentials.
- Official shop email, exact street address, GSTIN/PAN (if applicable), and WhatsApp Business number.
- Domain registrar, hosting, and MongoDB Atlas credentials.
- Razorpay `KEY_ID`, `KEY_SECRET`, `WEBHOOK_SECRET`; Cloudinary credentials; SMS/OTP provider API keys + DLT Entity/Template IDs; Gemini API key.
