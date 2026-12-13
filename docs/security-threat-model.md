# AgentSphere — Multi-Tenant AI Security & Threat Model

| Threat Vector | Mitigation Control | Verification |
| :--- | :--- | :--- |
| **Cross-Tenant Data Leakage** | Mandatory `x-tenant-id` header validation, tenant-filtered RAG queries, and PostgreSQL RLS policies (`app.current_tenant_id`). | `backend.test.js`, `database.test.js`, `aiEngineering.test.js` |
| **Prompt Injection & Policy Override** | Regex & heuristic inspection (`inspectPromptSecurity`) blocking instruction overrides and exfiltration attempts prior to tool execution. | `backend.test.js`, `aiEngineering.test.js` |
| **PII Leakage in Logs & Prompts** | Automatic masking (`redactPII`) of email addresses, Indian phone numbers, and 12-digit IDs into `[REDACTED_*]` tokens. | `aiEngineering.test.js`, `e2eFlow.test.js` |
| **Unauthorized Tool Execution** | Scoped `enabledTools` allowlist per agent plus mandatory human operator sign-off (`POST /executions/:id/approve`) for high-risk write tools. | `backend.test.js` |
| **Privilege Escalation (RBAC)** | `requireWriteRole` middleware blocks `viewer` roles from mutating agents, workflows, knowledge bases, or approving runs. | `backend.test.js` |
| **Noisy-Neighbor API Abuse** | Per-tenant sliding-window rate limiter (`429 RATE_LIMIT_EXCEEDED`) and monthly token quota caps. | `production.test.js` |