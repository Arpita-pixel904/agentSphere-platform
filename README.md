# AgentSphere — Multi-Tenant AI Agent, Knowledge & Workflow Automation Platform

**GitHub Repository:** [https://github.com/Arpita-pixel904/agentSphere-platform](https://github.com/Arpita-pixel904/agentSphere-platform)

AgentSphere is an enterprise multi-tenant AI SaaS platform enabling organizations to configure isolated AI agents, immutable versioned prompts, tenant-scoped knowledge bases, bounded multi-step workflows, multi-agent supervisor delegation, tool governance, real-time execution traces, grounded RAG retrieval, automated AI evaluations, containerized AI infrastructure, metered SaaS billing, developer API/webhook integrations, multi-region disaster recovery, and hash-chained compliance auditing.

---

## Completed Assessments (01 – 15)

| # | Assessment | Key Deliverables | Documentation |
| :--- | :--- | :--- | :--- |
| **01** | **AI SaaS Frontend** | Next.js 15 + TypeScript + Tailwind control plane with tenant switcher, Agent & Prompt Builder, Workflow Canvas, Knowledge Manager, and Execution Traces. | `docs/assessment-01-ai-saas-frontend.md` |
| **02** | **AI Platform Backend** | Modular ES Module Express.js REST APIs (`/api/v1`) with `x-tenant-id` isolation, RBAC (`owner`, `admin`, `operator`, `viewer`), token quotas, and human approval gates. | `docs/assessment-02-backend-apis.md` |
| **03** | **PostgreSQL + pgvector DB** | PostgreSQL 16 + `pgvector` (`vector(1536)`) schema with HNSW cosine index, Row-Level Security (RLS), migration runner, and idempotent seeds. | `docs/assessment-03-database-pgvector.md` |
| **04** | **Deployment & CI/CD** | Live Next.js-to-Express API client with resilient fallback, Render (`render.yaml`) & Vercel (`frontend/vercel.json`) configs, and GitHub Actions CI. | `docs/assessment-04-deployment-and-ci.md` |
| **05** | **Production Readiness** | Per-tenant sliding-window rate limiter, correlation IDs (`X-Request-Id`), `/api/v1/metrics` telemetry endpoint, and CLI smoke verifier. | `docs/assessment-05-production-readiness.md` |
| **06** | **AI Engineering & Evals** | Overlapping document chunker, cosine-similarity tenant RAG retriever, PII redaction, prompt injection rules, and `/api/v1/evals/benchmark`. | `docs/assessment-06-ai-engineering-rag-evals.md` |
| **07** | **E2E & Playground Studio** | Interactive **Playground & Eval Studio** UI tab for live prompt runs and golden benchmarks + full-stack end-to-end Vitest lifecycle tests. | `docs/assessment-07-e2e-and-eval-studio.md` |
| **08** | **Architecture & Threat Model** | System architecture data-flow diagram, multi-tenant AI threat model, and verification checklist. | `docs/assessment-08-final-capstone.md` |
| **09** | **Docker AI Infrastructure** | Multi-service `docker-compose.yml` & Dockerfiles for Frontend, Core API, FastAPI Inference Gateway, Worker, PostgreSQL+pgvector, and Redis with internal private networks & health checks. | `docs/assessment-09-docker-ai-infrastructure.md` |
| **10** | **Git & Prompt Governance** | Immutable prompt version registry with SHA-256 hashes, version diff API, 1-click rollback, Git secret-leak scanner, and release runbook. | `docs/assessment-10-git-and-prompt-governance.md` |
| **11** | **Billing & Token Metering** | SaaS subscription tiers (`Starter`, `Growth`, `Enterprise`), metered token usage billing API (`/api/v1/billing`), and **Billing & Quotas** UI tab. | `docs/assessment-11-billing-and-token-metering.md` |
| **12** | **API Keys & Webhooks** | Scoped tenant API key issuance/revocation (`agsp_live_...`), HMAC-SHA256 signed outbound webhooks, and **API Keys & Webhooks** UI tab. | `docs/assessment-12-api-keys-and-webhooks.md` |
| **13** | **DR & Multi-Region Failover** | Tenant snapshot backup/restore with SHA-256 checksums, regional failover routing, automated DR drills, and **DR & Failover** UI tab. | `docs/assessment-13-disaster-recovery-and-failover.md` |
| **14** | **Compliance & Audit Ledger** | Regulatory policy controls (`DPDP-IN-2023`, `SOC2-Type2`, `HIPAA`), SHA-256 hash-chained tamper-evident audit ledger, CSV export, and **Compliance & Audit** UI tab. | `docs/assessment-14-compliance-and-audit-governance.md` |
| **15** | **Multi-Agent Orchestration** | Supervisor router, bounded specialist agent delegation (`maxHops <= 4`), loop prevention, and **Multi-Agent Studio** UI tab. | `docs/assessment-15-multi-agent-orchestration.md` |

---

## Architecture, Security & Governance Docs
- **System Architecture:** `docs/architecture.md`
- **Security Threat Model:** `docs/security-threat-model.md`
- **Release & Rollback Runbook:** `docs/release-and-rollback-runbook.md`

---

## Quick Start & Full Verification

```cmd
node scripts/pre-commit-check.js

cd backend
npm install
npm test

cd ..\frontend
npm install
npm test
npm run build
cd ..