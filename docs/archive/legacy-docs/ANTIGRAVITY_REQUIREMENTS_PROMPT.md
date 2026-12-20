# Antigravity Task --- Finalize Maharaja Brands 2.0 BRD and SRS

## Role

Act as a Senior Business Analyst, Software Requirements Engineer, and
Technical Documentation Reviewer.

Your task is to review, complete, cross-check, and improve the two
requirements documents for Maharaja Brands 2.0:

-   `BRD.md`
-   `SRS.md`

The business owner has already completed an initial requirements
discovery process. Treat the decisions in these documents as the current
approved baseline unless they are explicitly marked TBD, proposed, or
requiring confirmation.

## Primary objective

Produce a coherent, implementation-ready **Business Requirements
Document (BRD)** and **Software Requirements Specification (SRS)** in
Markdown.

The documents must be complete enough to guide UI/UX design,
architecture, API design, database design, implementation, testing, and
deployment planning.

## Critical rules

1.  **Do not modify application source code.** This is a
    documentation-only task.
2.  Do not install dependencies, run migrations, change environment
    files, or modify application configuration.
3.  Do not invent business decisions, prices, policies, service
    locations, credentials, legal claims, or provider capabilities.
4.  Preserve all explicit business decisions in the supplied documents.
5.  If a requirement is ambiguous or contradictory, record it in a
    clearly structured `Open Decisions` / `TBD` register. Do not
    silently choose an interpretation.
6.  Separate:
    -   Confirmed business requirements.
    -   Proposed recommendations.
    -   Technical recommendations.
    -   Unresolved decisions.
7.  Use stable requirement IDs. Do not renumber existing IDs
    unnecessarily.
8.  Every functional requirement should be testable and use precise
    wording such as "The system shall...".
9.  Add acceptance criteria and traceability from business
    objectives/rules to SRS requirements and tests.
10. Do not claim that an existing feature works merely because source
    files, routes, models, or UI components exist.
11. Keep the initial website release separate from future Android/iOS
    scope.
12. Preserve the wholesale business model. Do not redesign it as
    ordinary single-item retail commerce.
13. Keep customer identity based on a verified, normalized phone number.
    Phone-number knowledge alone must never grant account access.
14. Existing order price and delivery-address snapshots must remain
    stable after catalogue/profile edits.
15. Payment state and order state must remain separate.
16. Inventory reservation and release must be described with concurrency
    and idempotency requirements.
17. Treat WhatsApp integration feasibility as a technical investigation.
    Do not assume a WhatsApp Business mobile-app account automatically
    provides API access.
18. Avoid exposing customer personal information unnecessarily. Respect
    the role permissions recorded in the BRD.
19. Use clear, professional Markdown. Include tables where they improve
    traceability.
20. Do not add a technology stack to the BRD unless it is already
    approved. Put architecture options in a separate technical decision
    document if needed.

## Project context to preserve

Maharaja Brands is a wholesale grocery/spices shop initially serving
Udangudi and nearby villages in Tamil Nadu.

The initial release is a responsive website with: - Customer-facing
storefront. - Shopkeeper management portal. - Shared backend and central
order management.

Future phase: - Android and iOS mobile applications reusing the backend
and business logic.

Order sources: - Website. - WhatsApp. - Phone call. - Walk-in / direct
shop visit.

Fulfilment: - Home delivery and shop pickup. - Father personally handles
delivery initially. - Father sets delivery charge manually per order. -
Customers may order 24/7; fulfilment follows shop availability. -
Customers may provide preferred delivery date/time; father may adjust
it. - Delivery address includes name, phone, village/locality, street,
address, landmark, and PIN code. - Saved addresses may be edited, but
placed orders preserve the address snapshot.

Customer identity: - Verified phone number is the primary customer
identity key. - Customers may self-register using OTP. - Father may
create a basic customer record for phone/walk-in orders. - Customer
later visits the website, verifies the same number, completes profile,
and accesses linked history. - Do not let a shop user create or know a
customer's OTP/password.

Family permissions: - Father: full operational control. - Mother: manage
orders, update order statuses, update inventory. - Brother: same
operational permissions as father. - Separate accounts for each family
member. - Audit important actions. - Any unclear account/security
administration permissions remain TBD.

Wholesale catalogue: - All physical shop products are intended to be
added. - Products support fixed packs, loose weight, or both. - Customer
selects total required quantity and packaging preference. - Example: 1kg
may be 20 × 50g or 10 × 100g, if configured for that product. - Packet
count and total weight must validate. - Pricing is primarily
packaging-dependent; father can modify prices. - Do not assume different
pack configurations have proportional/equal prices. - No universal
minimum order value. Father decides case by case. - Product-level
minimums/increments may be configured. - Existing orders preserve their
price snapshot. Any material change requires customer approval.

Orders: - Unified order history across all sources. - Father can create
orders for phone-call and walk-in customers. - Automatic acceptance was
selected, but father can reject/modify. Exact timing/state semantics
need to be clarified if not sufficiently precise. - Customer can edit
before confirmation; after confirmation, changes require father's
approval; once preparation begins, direct coordination and approval are
required. - Customer can request cancellation online or contact father
by phone/WhatsApp; father processes the request. - Proposed lifecycle:
placed, confirmed, preparing, ready for pickup or ready for delivery,
out for delivery, completed, with rejection/cancellation states. -
Father can add order notes.

Inventory: - Reserve stock when an order is accepted. - Release
reservation when order is cancelled. - Father and mother can make
authorized manual inventory updates. - Prevent overselling and double
release.

Payments: - Online payments and direct collection by father. - Automatic
online verification plus manual reconciliation. - Verify online payments
server-side; never trust browser redirects or screenshots alone. -
Directly collected payments must record method, actor, timestamp, and
reference where available. - Payment status is distinct from order
status. - Razorpay was selected in earlier planning but must be
revalidated for production.

Returns/refunds: - Father reviews and decides each request. -
Eligibility, refund methods, and timelines remain TBD.

WhatsApp: - Existing WhatsApp Business account is intended as the
starting point. - Customer experience should combine conversational
ordering, catalogue browsing, and guided ordering, with human
assistance. - WhatsApp is the preferred notification channel. - Verify
API eligibility, number coexistence/migration, templates, opt-in,
provider, and costs before implementation.

Notifications: - Notify customers about relevant order, payment,
cancellation, and modification events. - Notify shop users about new
orders and relevant updates. - Notification failure must not corrupt
core transactions.

Dashboard/reports: - Dashboard: today's orders, pending
confirmations/reviews, preparing orders, pending payments, today's
sales/revenue, low stock, recent customers, WhatsApp enquiries. -
Reports: daily/weekly/monthly sales, product sales, profit/expenses,
inventory movement, customer purchase, payment collection/pending
balances, order-source performance. - Profit reporting requires reliable
cost-price and expense data. - Customer history should show
business-relevant order information, not unnecessary private details.

Languages: - English and Tamil. - Tanglish (Tamil written in Roman
letters) for selected content, curated properly. - Customer language
preference should be supported; default language is TBD.

## Work plan

### Step 1 --- Inspect documentation and project context

-   Read the current `BRD.md` and `SRS.md` completely.
-   Inspect existing `docs/project-audit/` documentation if present,
    especially:
    -   `01-project-overview.md`
    -   `02-existing-architecture.md`
    -   `03-backend-audit.md`
    -   `04-customer-frontend-audit.md`
    -   `05-admin-portal-audit.md`
    -   `06-business-workflow-analysis.md`
    -   `07-mobile-technology-evaluation.md`
    -   `08-mobile-application-requirements.md`
    -   `09-security-and-production-audit.md`
    -   `10-development-roadmap.md`
    -   `11-blockers-and-decisions.md`
    -   `12-final-recommendation.md`
-   Use audit findings only as evidence about the existing repository,
    not as business approval.
-   Do not perform a broad source-code scan unless needed to resolve a
    documentation discrepancy.

### Step 2 --- Review the BRD

Ensure it contains: - Executive summary and business background. -
Business problems, objectives, and measurable success metrics (targets
marked TBD if unknown). - Stakeholders and user groups. - Scope,
out-of-scope, assumptions, constraints, and dependencies. - Confirmed
business workflows. - Family role/permission matrix. - Customer
identity/onboarding. - Wholesale product, packaging, quantity, and
pricing rules. - Order sources, fulfilment, delivery charges, and
address snapshot rules. - Order lifecycle, modification, cancellation,
payment, inventory, return/refund rules. - WhatsApp ordering and
communication goals. - Notifications, dashboard, reports, languages,
privacy. - Risks, acceptance criteria, glossary, approval, and change
control. - A clear open-decision register.

### Step 3 --- Review the SRS

Ensure it contains: - Purpose, scope, users, constraints, assumptions. -
Testable functional requirements with unique IDs and priorities. - Data
requirements and integrity constraints. - External interface
requirements. - Security, reliability, performance, usability,
maintainability, localization, privacy requirements. - Business rules. -
Order/payment/inventory state models. - Validation and calculation
rules. - Audit/observability requirements. - Error handling. - Unit,
integration, end-to-end, and security test requirements. - Acceptance
criteria. - Traceability matrix or traceability structure. - TBD
register.

### Step 4 --- Cross-document consistency review

Check that: - BRD business rules are represented in SRS requirements. -
Family permissions match exactly in both documents. - Order sources
match exactly. - Delivery and pickup rules match. - Price/address
snapshot behaviour matches. - Packaging and quantity examples do not
contradict pricing rules. - Order status and payment status are
separate. - Inventory reservation timing is consistent. - WhatsApp is
not falsely represented as technically integrated before feasibility is
confirmed. - Website is the initial release and native mobile apps are
future scope. - Every unresolved business decision is marked TBD and is
not treated as approved.

Resolve documentation contradictions only when the intended rule is
explicit in the project context. Otherwise add a TBD entry.

### Step 5 --- Improve quality

-   Remove duplicate or contradictory text.
-   Correct grammar and terminology.
-   Use consistent requirement IDs and enum names.
-   Make requirements atomic and testable.
-   Add missing acceptance criteria where supported by the confirmed
    requirements.
-   Distinguish business acceptance from technical test evidence.
-   Ensure Markdown tables render correctly.
-   Do not over-specify unapproved technical implementation.

### Step 6 --- Deliverables

Update only: - `BRD.md` - `SRS.md`

If the files are not in the repository root, ask before creating
duplicates or choose the existing documentation location and report it.

Optionally create: - `docs/requirements/TRACEABILITY.md` only if it
materially improves traceability and does not duplicate the SRS.

Do not modify application source code.

## Final validation

Before finishing: 1. Confirm both files exist and are readable. 2. Check
heading hierarchy and Markdown table formatting. 3. Check duplicate
requirement IDs. 4. Check every SRS requirement has a unique ID. 5.
Check all TBD items are explicitly identified. 6. Check no unsupported
provider capability or business policy is presented as confirmed. 7.
Check BRD and SRS consistency. 8. Provide a concise report.

## Required final report format

### Completed

-   List each document updated.

### Key improvements

-   List important gaps resolved.

### Open decisions

-   List the highest-priority business decisions still requiring the
    owner's confirmation.

### Validation

-   Markdown/structure checks performed.
-   Cross-document consistency checks performed.

### Not changed

-   Explicitly confirm application source code, dependencies,
    environment files, and configuration were not modified.

Do not start implementation after completing the documents. Wait for the
business owner's review and approval.
