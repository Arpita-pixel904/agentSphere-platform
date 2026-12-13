# Assessment 11 – Billing, Token Metering & Plan Enforcement

## Objective
Add SaaS subscription tiers, metered token cost accounting, quota utilization tracking, and RBAC-protected plan upgrades across both the Express backend and Next.js control plane.

## Deliverables
- **Billing & Metering Engine (`backend/src/services/billingService.js`, `backend/src/routes/billing.js`):**
  - `GET /api/v1/billing/plans` — Exposes `Starter`, `Growth`, and `Enterprise` tier limits and per-1K token pricing.
  - `GET /api/v1/billing/summary` — Calculates tenant-scoped token usage, remaining monthly quota, and estimated cycle charges.
  - `POST /api/v1/billing/upgrade` — Updates tenant tier and quota bounds (restricted to `owner`/`admin`/`operator` write roles).
- **Billing & Quotas UI (`frontend/src/components/billing/BillingAndQuotas.tsx`):** Displays live quota utilization, metered charges, and interactive tier switching.