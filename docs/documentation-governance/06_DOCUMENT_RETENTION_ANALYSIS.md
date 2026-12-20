# 06 — Documentation Retention & Cleanup Analysis

**Analysis Date:** 2026-12-20  
**Scope:** All **54** Markdown files inventoried in [05_COMPLETE_FILE_INVENTORY.md](./05_COMPLETE_FILE_INVENTORY.md) *(note: `05_COMPLETE_FILE_INVENTORY.md` itself is the 55th file, newly created and retained as active governance).*  
**Authoritative Baseline:** [BRD.md](../requirements/BRD.md) and [SRS.md](../requirements/SRS.md)  
**Mode:** Read-Only Analysis (no files modified, moved, or deleted)

---

## 1. Executive Summary

Out of **54** analyzed files under `docs/`:
- **10 files — `KEEP`:** Authoritative `BRD.md`, `SRS.md`, `Maharaja_Brands_Complete_Project_Report.md`, active governance (`01..04`), and active finalization registers (`02_BUSINESS_DECISIONS_REGISTER.md`, `04_TECHNICAL_FEASIBILITY_REVIEW.md`, `06_FINALIZATION_SUMMARY.md`).
- **19 files — `KEEP AS HISTORICAL` / `ARCHIVE`:**
  - `2` original v1.0 backups (`requirements/backup/*`) — **KEEP AS HISTORICAL** (never delete).
  - `12` pre-approval audit reports (`project-audit/*`) — **ARCHIVE** (preserve historical codebase findings from 2026-12-20).
  - `4` historical process artifacts (`ANTIGRAVITY_REQUIREMENTS_PROMPT.md`, `01_REQUIREMENTS_GAP_ANALYSIS.md`, `05_FINAL_BRD_SRS_RECOMMENDATIONS.md`, `BRD_v1.1_DRAFT.md`/`SRS_v1.1_DRAFT.md` — see matrix).
- **5 files — `VERIFY` / `MERGE`:** Root legacy `docs/*.md` (`api-inventory.md`, `api-integration-guide.md`, `frontend-integration-readiness.md`, `security-audit.md`, `backend-test-report.md`) plus `03_REQUIREMENTS_TRACEABILITY_MATRIX.md` require verification/refresh against Phase 1 code and approved `BRD`/`SRS`.
- **21 files — `REMOVE CANDIDATE`:**
  - `19` pre-synchronization backup files in `backup-sync-2026-12-20/` (only needed as a short-term rollback safety net after synchronization; identical to pre-banner versions).
  - `2` superseded v1.1 drafts (`BRD_v1.1_DRAFT.md`, `SRS_v1.1_DRAFT.md`) once their accepted points are confirmed in `BRD`/`SRS`.

---

## 2. SHA256 Comparison Results

### A. Approved Baseline vs. v1.0 Backups
| Pair | SHA256 | Identical? | Explanation |
|------|--------|------------|-------------|
| `requirements/SRS.md` vs. `requirements/backup/SRS.v1.0.bak.md` | `25231C29...79AEEB4` (both) | **Yes (Byte-Identical)** | `SRS.md` was approved without edits to v1.0. *(Note: `SRS §3.2` / `TBD-006..007` still lag behind `BRD §6.1`.)* |
| `requirements/BRD.md` vs. `requirements/backup/BRD.v1.0.bak.md` | `F20265F7...BF1158F` vs. `11353A41...3A786BD` | **No (Meaningful Diff)** | Approved `BRD.md` added Owner (`Murugakumar N`), Representative (`Maharaja M`), Mother `View business reports = Yes`, and Brother `Manage family/staff accounts = No`. |

### B. `backup-sync-2026-12-20/` (19 Files) vs. Current Counterparts
All **19** pairs have **different SHA256 hashes (`False`)**:
- **17 pairs** (`12` `project-audit/*` + `5` root `docs/*.md`): Differ **only** by the prepended `Historical Audit Record` / `Synchronization Notice` banner added on 2026-12-20.
- **2 pairs** (`finalization/02_BUSINESS_DECISIONS_REGISTER.md`, `finalization/06_FINALIZATION_SUMMARY.md`): Differ by the synchronization banner plus `BD-11`, `BD-14` (Web-first), and `BD-15` (approved contacts).

---

## 3. Duplicate, Overlap & Broken Reference Analysis

- **Exact Content Duplicate (1 pair):** `requirements/SRS.md` and `requirements/backup/SRS.v1.0.bak.md` (keep `backup/` as immutable v1.0 snapshot).
- **Pre-Sync Backup Overlap (19 pairs):** `backup-sync-2026-12-20/*` duplicates the active files minus the 2026-12-20 sync banners.
- **Thematic Overlap:**
  - `project-audit/09-security-and-production-audit.md` vs. `security-audit.md`: Both audit backend security, but `security-audit.md` (Dec 17) contains **false/unverified claims** (cookie auth, per-endpoint rate limits), while `09` (Dec 20) documents actual code defects (`GET /settings/admin` secret leak, client-supplied Razorpay `amount`).
  - `project-audit/01..12` vs. `Maharaja_Brands_Complete_Project_Report.md`: `project-audit/07, 08, 10, 12` reflect the superseded Mobile-first proposal; `Complete_Project_Report.md` aligns with Web-first `BRD`/`SRS`.
- **Broken / Stale Internal References:**
  - `api-integration-guide.md` links to `/docs/api-inventory.md` (root-relative web path instead of `./api-inventory.md`).
  - `ANTIGRAVITY_REQUIREMENTS_PROMPT.md` references `docs/requirements/TRACEABILITY.md` (never created; use `03_REQUIREMENTS_TRACEABILITY_MATRIX.md`).
  - `Maharaja_Brands_Complete_Project_Report.md §29` lists 13 target architecture/ops docs not yet created.

---

## 4. Complete 54-File Retention Decision Matrix

*(Columns: Path | Purpose | Unique Info | Overlap | Referenced By | Currency | Decision | Justification | Destination | Removal Risk)*

### A. Requirements & Approved Baseline (`requirements/` & `requirements/backup/`)
| # | Relative Path | Purpose | Unique Useful Info | Overlap | Referenced By | Accuracy & Currency | Decision | Justification | Merge/Archive Dest | Removal Risk |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `requirements/BRD.md` | Authoritative business requirements | Approved owner/rep, Mother/Brother RBAC, wholesale rules | Summarized in Report & Register | `SRS.md`, Governance, Audit banners | **Current (Approved)** | **KEEP** | Source of truth for business scope | Active `docs/requirements/` | **Critical** — loses approved baseline |
| 2 | `requirements/SRS.md` | Authoritative software requirements | Detailed P0/P1/P2 FRs, NFRs, state models, TBDs | Matches `SRS.v1.0.bak.md` | Governance, Finalization, Audit banners | **Current (Approved)** *(minor TBD-006/007 lag)* | **KEEP** | Source of truth for engineering | Active `docs/requirements/` | **Critical** — loses approved spec |
| 3 | `requirements/Maharaja_Brands_Complete_Project_Report.md` | Consolidated project report | Appendix A/B/C checklists, risk register | Overlaps `BRD`/`SRS` narrative | `01_GAP_ANALYSIS`, Governance | **Current (Supporting)** | **KEEP** (or `MERGE` Appendix A–C into `BRD`/ops) | Useful executive & release checklist | Active `docs/requirements/` | **Medium** — loses Appendix A/B/C |
| 4 | `requirements/backup/BRD.v1.0.bak.md` | Pre-edit BRD v1.0 backup | Original unedited `BRD` before owner edits | 98% overlaps `BRD.md` | `BRD_v1.1_DRAFT`, Governance | **Historical** | **KEEP AS HISTORICAL** | Preserves pre-approval baseline diff | `docs/archive/backups/` | **Medium** — loses audit trail |
| 5 | `requirements/backup/SRS.v1.0.bak.md` | Pre-edit SRS v1.0 backup | Original unedited `SRS` | 100% identical to `SRS.md` | `SRS_v1.1_DRAFT`, Governance | **Historical** | **KEEP AS HISTORICAL** | Immutable v1.0 snapshot | `docs/archive/backups/` | **Low** (identical to `SRS.md`), keep for policy |
| 6 | `requirements/BRD_v1.1_DRAFT.md` | Pre-approval draft delta | Proposed RD-01..04 notes | Superseded by `BRD.md` + `02_REGISTER` | `06_FINALIZATION_SUMMARY`, Governance | **Obsolete** | **REMOVE CANDIDATE** | Superseded once `BRD.md` was approved | Archive or remove after review | **Low** |
| 7 | `requirements/SRS_v1.1_DRAFT.md` | Pre-approval draft delta | Proposed Phase 1 remediation list | Captured in `04_FEASIBILITY` & `03_RTM` | `06_FINALIZATION_SUMMARY`, Governance | **Obsolete** | **REMOVE CANDIDATE** | Superseded once `SRS.md` was approved | Archive or remove after review | **Low** |
| 8 | `requirements/ANTIGRAVITY_REQUIREMENTS_PROMPT.md` | Prompt used to generate BRD/SRS | Original elicitation constraints | Superseded by `BRD`/`SRS` | Governance only | **Historical** | **ARCHIVE** | Explains how `BRD`/`SRS` were structured | `docs/archive/requirements-process/` | **Low** |

### B. Requirements Finalization (`requirements/finalization/`)
| # | Relative Path | Purpose | Unique Useful Info | Overlap | Referenced By | Accuracy & Currency | Decision | Justification | Merge/Archive Dest | Removal Risk |
|---|---|---|---|---|---|---|---|---|---|---|
| 9 | `requirements/finalization/01_REQUIREMENTS_GAP_ANALYSIS.md` | Cross-doc contradiction analysis | C-01..C-08 conflict log | Overlaps `02_CONSISTENCY_REPORT` | `06_FINALIZATION_SUMMARY`, Governance | **Historical** | **ARCHIVE** | Explains why `BRD`/`SRS` differed from `project-audit` | `docs/archive/finalization/` | **Low** |
| 10 | `requirements/finalization/02_BUSINESS_DECISIONS_REGISTER.md` | Active decision & TBD tracker | BD-01..15, RD-01..04, private data list | Tracks `BRD`/`SRS` decisions | `BRD_v1.1_DRAFT`, Governance | **Current** | **KEEP** | Central register of confirmed vs. open TBDs | Active `docs/requirements/` | **High** — loses decision tracking |
| 11 | `requirements/finalization/03_REQUIREMENTS_TRACEABILITY_MATRIX.md` | BRD → SRS → Code RTM | Maps every FR group to files & status | Overlaps `03/04/05-audit` | Governance | **Verify / Update** | **KEEP** (update in Phase 1) | Required by `SRS §14` | Active `docs/requirements/` | **High** — `SRS §14` mandates RTM |
| 12 | `requirements/finalization/04_TECHNICAL_FEASIBILITY_REVIEW.md` | Codebase feasibility vs. SRS | Wholesale, 4-channel, WhatsApp API feasibility | Summarizes `project-audit` | Governance | **Current** | **KEEP** | Essential engineering bridge to Phase 1 | Active `docs/architecture/` | **Medium** |
| 13 | `requirements/finalization/05_FINAL_BRD_SRS_RECOMMENDATIONS.md` | Pre-approval edit proposals | Minor recommendation log | Superseded by `BRD.md` & `02_CONSISTENCY` | Governance | **Historical** | **ARCHIVE** | Pre-approval working note | `docs/archive/finalization/` | **Low** |
| 14 | `requirements/finalization/06_FINALIZATION_SUMMARY.md` | Finalization executive summary | Rollup of finalization phase | Summarizes `01..05` | Governance | **Current** | **ARCHIVE** (once Phase 1 starts) | Phase-gate summary | `docs/archive/finalization/` | **Low** |

### C. Legacy Root Docs (`docs/*.md` — 5 files)
| # | Relative Path | Purpose | Unique Useful Info | Overlap | Referenced By | Accuracy & Currency | Decision | Justification | Merge/Archive Dest | Removal Risk |
|---|---|---|---|---|---|---|---|---|---|---|
| 15 | `api-inventory.md` | Endpoint & payload inventory | Detailed request/response examples | Partial overlap with `03-backend-audit` | `api-integration-guide.md`, Governance | **Outdated** | **VERIFY** (then update to `API_SPECIFICATION.md`) | Missing wholesale, `source`, addresses; has route bug | `docs/api/API_SPECIFICATION.md` | **Medium** — useful endpoint reference |
| 16 | `api-integration-guide.md` | Frontend API usage snippets | Axios/fetch examples, Razorpay flow | Overlaps `api-inventory.md` | Governance | **Outdated** | **MERGE** (into `API_SPECIFICATION.md` or update) | Useful client integration examples once API is fixed | `docs/api/API_SPECIFICATION.md` | **Low-Medium** |
| 17 | `backend-test-report.md` | Dec 2026 Vitest report (58/58) | Vitest config & test case list | Covered in `04_FEASIBILITY` | `01_GAP_ANALYSIS`, Governance | **Unverified** | **VERIFY** | Vitest hung on `mongodb-memory-server` on 2026-12-20 | `docs/testing/TEST_REPORT.md` | **Low** |
| 18 | `frontend-integration-readiness.md` | Dec 2026 readiness checklist | Integration checklist items | Contradicted by `04-customer-frontend-audit` | `01_GAP_ANALYSIS`, Governance | **Inaccurate / Outdated** | **REMOVE CANDIDATE** (or **ARCHIVE**) | Falsely marks broken `client/` & empty `admin/` as Ready | `docs/archive/legacy-docs/` | **Low** |
| 19 | `security-audit.md` | Dec 2026 security checklist | Original security posture table | Overlaps `09-security-and-production-audit` | `01_GAP_ANALYSIS`, Governance | **Inaccurate / Unverified** | **MERGE** (reconcile with `09-security` into one active security doc) | Claims cookie auth & per-endpoint rate limits not in code | `docs/security/SECURITY_AUDIT.md` | **Low-Medium** |

### D. Pre-Approval Project Audit (`project-audit/` — 12 files)
| # | Relative Path | Purpose | Unique Useful Info | Overlap | Referenced By | Accuracy & Currency | Decision | Justification | Merge/Archive Dest | Removal Risk |
|---|---|---|---|---|---|---|---|---|---|---|
| 20 | `project-audit/01-project-overview.md` | Repo inventory & doc vs. code check | Exact repo state on 2026-12-20 | Overlaps `01_GAP_ANALYSIS` | `ANTIGRAVITY_PROMPT`, Governance | **Historical** | **ARCHIVE** | Preserves pre-approval codebase baseline | `docs/archive/project-audit/` | **Medium** |
| 21 | `project-audit/02-existing-architecture.md` | Stack, workspaces, `shared/` audit | Exact dependency versions, DB transaction coupling | Unique architecture snapshot | `ANTIGRAVITY_PROMPT`, Governance | **Historical** (useful for `ARCHITECTURE.md`) | **KEEP AS HISTORICAL** / **MERGE** into `ARCHITECTURE.md` | Accurate technical snapshot of `shared/` & `server/` | `docs/archive/project-audit/` | **Medium** |
| 22 | `project-audit/03-backend-audit.md` | Line-by-line `server/` defect audit | Exact route shadowing, `items[0]`, `ObjectId()`, secret leak | Referenced by `03_RTM` | `ANTIGRAVITY_PROMPT`, Governance | **Current Technical Evidence** | **KEEP** (or **MERGE** into Phase 1 backlog) | Actionable bug list for Phase 1 | `docs/archive/project-audit/` | **High** — contains exact bug locations |
| 23 | `project-audit/04-customer-frontend-audit.md` | `client/` build & import audit | `Checkout.tsx:646`, `../../` imports, `useAuth`/`itemCount` | Referenced by `03_RTM` | `ANTIGRAVITY_PROMPT`, Governance | **Current Technical Evidence** | **KEEP** (until `client/` repaired) | Exact list of `client/` compile failures | `docs/archive/project-audit/` | **High** — needed to fix `client/` |
| 24 | `project-audit/05-admin-portal-audit.md` | `admin/` empty-dir & API readiness | Confirms `admin/` = 0 files & API gaps | Referenced by `03_RTM` | `ANTIGRAVITY_PROMPT`, Governance | **Current Technical Evidence** | **ARCHIVE** (after `admin/` started) | Documents `admin/` starting state | `docs/archive/project-audit/` | **Low** |
| 25 | `project-audit/06-business-workflow-analysis.md` | 17-area & 3-step verification audit | Code-level defects in `verifyPayment`/`contactCustomer` | Overlaps `BRD`/`SRS` (retail vs wholesale) | `ANTIGRAVITY_PROMPT`, Governance | **Historical** | **ARCHIVE** | Superseded on policy by `BRD`/`SRS`, but code findings valid | `docs/archive/project-audit/` | **Medium** |
| 26 | `project-audit/07-mobile-technology-evaluation.md` | Expo vs. PWA vs. Flutter | Mobile architecture evaluation | Contradicts `BRD` Web-first timing | `ANTIGRAVITY_PROMPT`, Governance | **Historical (Future Phase)** | **ARCHIVE** | Useful when mobile phase begins | `docs/archive/project-audit/` | **Low** |
| 27 | `project-audit/08-mobile-application-requirements.md` | 21 mobile module specs | Mobile screen/API mapping | Future scope per `BRD §4.2` | `ANTIGRAVITY_PROMPT`, Governance | **Historical (Future Phase)** | **ARCHIVE** | Useful when mobile phase begins | `docs/archive/project-audit/` | **Low** |
| 28 | `project-audit/09-security-and-production-audit.md` | Code-verified security defects | 7 confirmed defects (`settings.ts`, `env.ts`, `orders.ts`, `auth.ts`) | Supersedes `security-audit.md` | `ANTIGRAVITY_PROMPT`, Governance | **Current Technical Evidence** | **KEEP** (merge with `security-audit.md`) | Most accurate security defect list | `docs/security/SECURITY_AUDIT.md` | **High** — critical security findings |
| 29 | `project-audit/10-development-roadmap.md` | Mobile-first 9-phase roadmap | Phase tasks & risks | Superseded on order by `BRD` Web-first | `ANTIGRAVITY_PROMPT`, Governance | **Historical** | **ARCHIVE** | Needs Web-first re-sequencing | `docs/archive/project-audit/` | **Low** |
| 30 | `project-audit/11-blockers-and-decisions.md` | Pre-approval blockers & TBDs | Status matrix & blockers | Superseded by `02_BUSINESS_DECISIONS_REGISTER` | `ANTIGRAVITY_PROMPT`, Governance | **Historical** | **ARCHIVE** | Replaced by `02_BUSINESS_DECISIONS_REGISTER` | `docs/archive/project-audit/` | **Low** |
| 31 | `project-audit/12-final-recommendation.md` | Mobile-first summary | Concise recommendation | Superseded by `BRD`/`SRS` Web-first | `ANTIGRAVITY_PROMPT`, Governance | **Historical** | **ARCHIVE** | Pre-approval recommendation | `docs/archive/project-audit/` | **Low** |

### E. Documentation Governance (`documentation-governance/` — 4 files)
| # | Relative Path | Purpose | Unique Useful Info | Overlap | Referenced By | Accuracy & Currency | Decision | Justification | Merge/Archive Dest | Removal Risk |
|---|---|---|---|---|---|---|---|---|---|---|
| 32 | `documentation-governance/01_DOCUMENTATION_INVENTORY.md` | Governance file catalog | Status & maintenance flags | Complements `05_COMPLETE_FILE_INVENTORY` | Governance | **Current** | **KEEP** | Active governance index | `docs/documentation-governance/` | **Medium** |
| 33 | `documentation-governance/02_DOCUMENTATION_CONSISTENCY_REPORT.md` | Cross-doc consistency log | `BRD` vs `SRS` `TBD-006/007` lag & legacy gaps | Consolidates `01_GAP_ANALYSIS` | All sync banners | **Current** | **KEEP** | Tracks active doc inconsistencies | `docs/documentation-governance/` | **Medium** |
| 34 | `documentation-governance/03_DOCUMENTATION_CHANGELOG.md` | Synchronization edit log | Records all 19 sync edits | None | Governance | **Current** | **KEEP** | Audit trail of doc changes | `docs/documentation-governance/` | **Low-Medium** |
| 35 | `documentation-governance/04_DOCUMENTATION_STATUS.md` | Authoritative vs. historical map | Defines source of truth & open doc tasks | None | `06_FINALIZATION_SUMMARY` | **Current** | **KEEP** | Prevents using obsolete docs | `docs/documentation-governance/` | **Medium** |

### F. Pre-Synchronization Backups (`backup-sync-2026-12-20/` — 19 files: Rows 36–54)
| # | Relative Path(s) | Purpose | Unique Useful Info | Overlap | Referenced By | Accuracy & Currency | Decision | Justification | Merge/Archive Dest | Removal Risk |
|---|---|---|---|---|---|---|---|---|---|---|
| 36–40 | `backup-sync-2026-12-20/{api-integration-guide,api-inventory,backend-test-report,frontend-integration-readiness,security-audit}.md` (5 files) | Pre-sync backup of root `docs/*.md` | Original text without 2026-12-20 banner | 100% identical to current files minus 1-paragraph banner | `03_DOCUMENTATION_CHANGELOG` | **Historical Rollback** | **REMOVE CANDIDATE** | Git + current files retain full content; no unique info | Delete after sync sign-off | **None** |
| 41–42 | `backup-sync-2026-12-20/finalization/{02_BUSINESS_DECISIONS_REGISTER,06_FINALIZATION_SUMMARY}.md` (2 files) | Pre-sync backup of 2 finalization files | Pre-`BD-14/15` wording | Superseded by updated `finalization/` files | `03_DOCUMENTATION_CHANGELOG` | **Historical Rollback** | **REMOVE CANDIDATE** | Superseded by current `02` and `06` | Delete after sync sign-off | **None** |
| 43–54 | `backup-sync-2026-12-20/project-audit/01..12*.md` (12 files) | Pre-sync backup of `project-audit/` | Original audit text without 2026-12-20 banner | 100% identical to `project-audit/*` minus 1-paragraph banner | `03_DOCUMENTATION_CHANGELOG` | **Historical Rollback** | **REMOVE CANDIDATE** | Redundant safety backup once `project-audit/` is verified | Delete after sync sign-off | **None** |

---

## 5. Documents Recommended for Consolidation (`MERGE`)
1. **Security:** Merge verified code findings from `project-audit/09-security-and-production-audit.md` + corrected posture table into one active `docs/security/SECURITY_AUDIT.md` (replacing legacy `security-audit.md`).
2. **API Specification:** Merge `api-inventory.md` + `api-integration-guide.md` + Phase 1 fixes (`03-backend-audit.md`) into one active `docs/api/API_SPECIFICATION.md`.
3. **Architecture:** Merge `project-audit/02-existing-architecture.md` + `finalization/04_TECHNICAL_FEASIBILITY_REVIEW.md` into `docs/architecture/ARCHITECTURE.md`.

---

## 6. Proposed Clean Directory Structure (Future State — Do Not Implement Yet)

```text
docs/
├── requirements/
│   ├── BRD.md                              # Authoritative (Approved)
│   ├── SRS.md                              # Authoritative (Approved)
│   ├── Maharaja_Brands_Complete_Project_Report.md
│   ├── BUSINESS_DECISIONS_REGISTER.md      # Moved from finalization/02
│   ├── REQUIREMENTS_TRACEABILITY_MATRIX.md # Moved from finalization/03
│   └── backup/
│       ├── BRD.v1.0.bak.md                 # Immutable v1.0 backup
│       └── SRS.v1.0.bak.md                 # Immutable v1.0 backup
├── architecture/
│   ├── ARCHITECTURE.md                     # Consolidated technical baseline
│   └── TECHNICAL_FEASIBILITY_REVIEW.md
├── api/
│   └── API_SPECIFICATION.md                # Consolidated inventory + integration guide
├── security/
│   └── SECURITY_AUDIT.md                   # Consolidated verified security findings
├── testing/
│   └── TEST_REPORT.md                      # Fresh verified Vitest + tsc results
├── governance/
│   ├── DOCUMENTATION_INVENTORY.md
│   ├── DOCUMENTATION_CONSISTENCY_REPORT.md
│   ├── DOCUMENTATION_STATUS.md
│   └── COMPLETE_FILE_INVENTORY.md
└── archive/
    ├── project-audit/                      # Historical 2026-12-20 audit (01..12)
    ├── finalization/                       # Historical 01, 05, 06
    └── legacy-docs/                        # frontend-integration-readiness, prompt
```

---

## 7. Risks & Unresolved Questions
1. **`SRS.md` vs. `BRD.md §6.1`:** `SRS.md §3.2` / `TBD-006..007` still need owner sign-off to align with `BRD.md §6.1` (Mother reports `Yes`; Brother user-admin `No`).
2. **Vitest Unverified:** `npm run test --workspace=server` has not passed in this environment (`mongodb-memory-server` hang); `TEST_REPORT.md` cannot be marked verified until tests run cleanly.
3. **Removing `03-backend-audit.md` / `04-customer-frontend-audit.md` too early:** Do **not** archive or remove these until Phase 1 bug fixes are completed.

---

## 8. Recommended Cleanup Sequence (Upon Approval)
1. **Approve removal of `docs/backup-sync-2026-12-20/` (19 files)** and superseded `BRD_v1.1_DRAFT.md` / `SRS_v1.1_DRAFT.md` (2 files) — eliminates 21 redundant files immediately with zero information loss.
2. **Archive** `project-audit/` (after Phase 1 fixes are tracked), `ANTIGRAVITY_REQUIREMENTS_PROMPT.md`, `frontend-integration-readiness.md`, and `finalization/01, 05, 06` into `docs/archive/`.
3. **Consolidate** active `API_SPECIFICATION.md`, `SECURITY_AUDIT.md`, and `ARCHITECTURE.md` during Phase 1 backend stabilization.
4. **Update** `documentation-governance/` links to reflect the cleaned structure.
