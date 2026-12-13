# Assessment 02 – AI Platform Backend APIs

## Objective
Implement the multi-tenant Node.js + Express backend for **AgentSphere** with strict tenant isolation (`x-tenant-id`), RBAC write protection (`x-user-role`), Zod payload validation, prompt injection detection, scoped tool execution, token quota metering, and human-in-the-loop approval workflows.

## API Endpoints (`/api/v1`)
- `GET /health` — Service health probe.
- `GET /tenants` & `GET /tenants/current` — Workspace listing and tenant token usage telemetry.
- `GET /agents`, `POST /agents`, `PATCH /agents/:agentId` — Tenant-scoped agent configuration with automatic patch versioning.
- `GET /workflows`, `POST /workflows` — Bounded workflow pipeline persistence.
- `GET /knowledge`, `POST /knowledge` — Tenant-isolated knowledge document ingestion.
- `GET /executions`, `POST /executions/run`, `POST /executions/:executionId/approve` — Guardrailed agent execution runtime and operator approval sign-off.

## Setup & Test Commands
```cmd
cd backend
npm install
npm test
npm run dev