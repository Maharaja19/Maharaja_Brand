# 05 — Final BRD & SRS Recommendations

*(Note: Deliverable filename normalized from `05_FINAL_BR D_SRS_RECOMMENDATIONS.md` to `05_FINAL_BRD_SRS_RECOMMENDATIONS.md`.)*

## 1. Recommended Changes to `BRD.md` (Applied in `BRD_v1.1_DRAFT.md`)
1. **Resolve Platform Sequencing Explicitly:** Keep `Responsive Web + Admin Portal` as Phase 1/MVP or explicitly update to `Mobile App (Expo) + Web Admin` once the owner confirms **RD-01**; add a clear decision gate in `§4.1`.
2. **Align Order Acceptance & 3-Step Verification (`§10.1–10.2`):** Clarify how `PLACED → CONFIRMED` works for online vs. COD vs. pickup orders so `BRD` and `SRS` do not conflict with `server/` verification controls.
3. **Add Privacy & Secret Hygiene Constraint (`§16.1`):** Explicitly prohibit hardcoding owner phone/email/address or provider keys in `shared/` or frontend source files (matching `Report Appendix A`).
4. **Stage WhatsApp & AI Pragmatically (`§4.1–4.2, §12`):** Clarify that MVP supports manual `WHATSAPP` order intake + click-to-WhatsApp, while automated WhatsApp Business API & Gemini AI assistant are staged post-MVP.

---

## 2. Recommended Changes to `SRS.md` (Applied in `SRS_v1.1_DRAFT.md`)
1. **Reconcile State Machine (`§8.1`):** Unify `SRS` order states (`PLACED`, `CONFIRMED`, `REJECTED`, `PREPARING`, `READY_FOR_PICKUP`, `READY_FOR_DELIVERY`, `OUT_FOR_DELIVERY`, `COMPLETED`, `CANCELLATION_REQUESTED`, `CANCELLED`) with `server/` verification flags (`paymentVerified`, `customerContacted`, `addressVerified`—skipping `addressVerified` for `PICKUP`).
2. **Specify Exact Family RBAC Mapping (`§3.2`):** Replace generic role assumptions in code with explicit mapping for `Father` (Owner), `Brother` (Co-Owner/Admin — security admin TBD), and `Mother` (`orders:read/write`, `inventory:read/write` only).
3. **Add Mandatory Remediation Requirements for Existing Codebase (`§3.5, §3.6, §3.10, §6.1`):**
   - Server-side `amount` calculation for Razorpay orders + `/api/orders/razorpay/webhook` raw-body HMAC verification.
   - `/api/auth/addresses` CRUD endpoints.
   - Removal of secret fields from `GET /api/settings/admin`.
   - Cloudinary image upload endpoint with MIME/size validation.
4. **Align `NFR-REL-002` with MongoDB Replica Set:** Document MongoDB Replica Set as a hard infrastructure requirement for `withTransaction` atomic stock reservations.
