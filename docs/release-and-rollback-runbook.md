# AgentSphere — Git & Prompt Release / Rollback Runbook

## 1. Git Branching & Commit Convention
- **`main`:** Protected production branch synced with Render (Backend) and Vercel (Frontend).
- **Conventional Commits:** Every assessment and feature change uses scoped commits (`feat(assessment-XX): ...`, `fix(...)`, `docs(...)`).
- **Pre-Commit Secret Scan:** Run `node scripts/pre-commit-check.js` prior to pushing to guarantee `.env` files and credentials are never committed.

## 2. Prompt Version Lifecycle & Rollback Procedure
1. **Publish New Prompt Revision:**
   `POST /api/v1/prompts/:agentId/versions` with `x-tenant-id` and `x-user-role: admin`.
   - Automatically increments patch version (`v1.4.2` → `v1.4.3`), computes a deterministic SHA-256 hash, and stores an immutable audit entry.
2. **Compare Prompt Revisions:**
   `GET /api/v1/prompts/:agentId/diff?from=v1.4.2&to=v1.4.3`
3. **Emergency Rollback:**
   `POST /api/v1/prompts/:agentId/rollback` with `{ "targetVersion": "v1.4.2" }`.
   - Restores the verified prompt and model parameters while recording a forward audit entry (`v1.4.4`) so history is never overwritten.