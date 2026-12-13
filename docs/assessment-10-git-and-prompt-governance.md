# Assessment 10 – Git and Prompt Version Governance

## Objective
Establish immutable prompt lifecycle governance and repository release safety for **AgentSphere**, ensuring every prompt modification is hashed, versioned, diffable, and safely reversible without losing audit history.

## Deliverables
- **Prompt Version Registry & Diff Engine (`backend/src/services/promptGovernance.js`, `backend/src/routes/prompts.js`):**
  - `GET /api/v1/prompts/:agentId/versions` — Lists immutable prompt history with SHA-256 content hashes and change reasons.
  - `POST /api/v1/prompts/:agentId/versions` — Publishes a new semantic patch release (`v1.4.2` → `v1.4.3`).
  - `GET /api/v1/prompts/:agentId/diff?from=...&to=...` — Compares prompt text, model, temperature, and hashes across versions.
  - `POST /api/v1/prompts/:agentId/rollback` — Restores a verified prior release while creating a forward audit record.
- **Git Secret Scanner (`scripts/pre-commit-check.js`) & Runbook (`docs/release-and-rollback-runbook.md`):** Prevents accidental commits of `.env` files, API keys, or private credentials.