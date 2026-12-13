# Assessment 14 – Agent Compliance, Governance Policies & Immutable Audit Export

## Objective
Provide enterprise compliance governance for **AgentSphere** with tenant-level regulatory policy controls (`DPDP-IN-2023`, `SOC2-Type2`, `HIPAA`), a SHA-256 hash-chained tamper-evident audit ledger, and CSV audit report exports.

## Deliverables
- **Compliance & Hash-Chained Audit Service (`backend/src/services/complianceAudit.js`, `backend/src/routes/compliance.js`):**
  - `GET /api/v1/compliance/policy` & `PATCH /api/v1/compliance/policy` — Manages tenant data residency, PII redaction mandates, and log retention policies.
  - `GET /api/v1/compliance/audit` & `POST /api/v1/compliance/audit` — Records governance actions into a cryptographically linked SHA-256 hash chain and verifies chain integrity.
  - `GET /api/v1/compliance/audit/export.csv` — Streams tenant-scoped CSV compliance audit reports.
- **Compliance & Audit Console (`frontend/src/components/compliance/ComplianceAuditConsole.tsx`):** Control plane tab for updating governance policies and exporting audit CSVs.