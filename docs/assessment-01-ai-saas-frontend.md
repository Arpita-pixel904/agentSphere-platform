# Assessment 01 – AI SaaS Frontend

## Objective
Build the multi-tenant control plane UI for **AgentSphere**, covering tenant workspace switching, agent configuration, prompt version editing, structured workflow step building, knowledge source ingestion, scoped tool selection, execution trace inspection, and token quota dashboards.

## Architecture & Design Decisions
- **Tenant Isolation in UI State:** Switching tenants (`tenant-acme-01` vs. `tenant-nova-02`) cleanly filters active agents, workflow pipelines, vector knowledge documents, and execution traces without leaking state across organizations.
- **Schema-Driven Input Validation (`Zod`):** All agent prompts, temperature/token bounds, file types (`.pdf`, `.md`, `.csv`, `.txt`), and bounded workflow step timeouts are validated before state mutation.
- **Human-in-the-Loop Governance:** Execution traces in `Awaiting Approval` state allow operators to review and approve gated high-risk tool actions.

## Setup & Test Commands
```cmd
cd frontend
npm install
npm test
npm run dev