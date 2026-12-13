# Assessment 03 – PostgreSQL + pgvector Database Layer

## Objective
Design and implement the relational + vector persistence layer for **AgentSphere** using PostgreSQL 16 and `pgvector`, enforcing multi-tenant isolation at both the query and Row-Level Security (RLS) layers.

## Schema Overview (`backend/db/migrations/001_init_agentsphere_pgvector.sql`)
- **`tenants` & `tenant_users`**: Organization plans, monthly token quotas, and role-based user memberships (`owner`, `admin`, `operator`, `viewer`).
- **`agents` & `agent_prompt_versions`**: Tenant-scoped AI agent configurations with immutable prompt version audit history.
- **`workflows`**: Bounded JSONB execution pipelines linked to agents and tenants.
- **`knowledge_documents` & `knowledge_chunks`**: Document metadata and 1536-dimensional `vector(1536)` embeddings indexed with HNSW (`vector_cosine_ops`) for low-latency semantic retrieval.
- **`execution_traces`**: Full audit trail of agent runs, token consumption, step timings, policy blocks, and human approvals.

## Defense-in-Depth Tenant Isolation
1. **Application Layer:** Every SQL query explicitly filters by `tenant_id = $1`.
2. **Database Layer (RLS):** `withTenantTransaction()` sets `app.current_tenant_id` per transaction, activating PostgreSQL Row-Level Security policies across all tenant tables.

## Local Database Setup (Docker)
```cmd
docker compose up -d
cd backend
npm install
npm run db:migrate
npm run db:seed
npm test