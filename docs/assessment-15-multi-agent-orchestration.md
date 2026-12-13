# Assessment 15 – Multi-Agent Collaboration, Supervisor Routing & Delegation Graph

## Objective
Enable bounded multi-agent task delegation in **AgentSphere** where a supervisor planner coordinates specialist sub-agents (`Tenant Knowledge Researcher`, `Policy & Risk Guardrail Reviewer`, `Action & Webhook Coordinator`) under strict hop limits and tenant isolation.

## Deliverables
- **Multi-Agent Orchestrator (`backend/src/services/multiAgentOrchestrator.js`, `backend/src/routes/orchestrate.js`):**
  - `GET /api/v1/orchestrate/roster` — Lists tenant-scoped specialist nodes and maximum hop limits.
  - `POST /api/v1/orchestrate/delegate` — Executes bounded multi-hop agent collaboration with PII redaction, prompt injection defense, and loop prevention (`INVALID_HOP_BUDGET` when `maxHops > 4`).
- **Multi-Agent Studio UI (`frontend/src/components/orchestration/MultiAgentStudio.tsx`):** Interactive control plane view visualizing supervisor-to-specialist handoffs and consensus output.