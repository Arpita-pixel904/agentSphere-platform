# Assessment 12 – Tenant API Keys & HMAC-Signed Webhooks

## Objective
Enable enterprise external integrations for **AgentSphere** via tenant-scoped API key issuance/revocation and HMAC-SHA256 signed outbound event webhooks.

## Deliverables
- **API Keys & Webhooks Service (`backend/src/services/webhookAndKeys.js`, `backend/src/routes/integrations.js`):**
  - `GET /api/v1/integrations/api-keys`, `POST /api/v1/integrations/api-keys`, `POST /api/v1/integrations/api-keys/:keyId/revoke` — Issues hashed API keys (`agsp_live_...`) with explicit permission scopes and one-time plaintext reveal.
  - `GET /api/v1/integrations/webhooks`, `POST /api/v1/integrations/webhooks`, `POST /api/v1/integrations/webhooks/:webhookId/test` — Registers HTTPS event callbacks and signs payloads using `HMAC-SHA256`.
- **Developer Integrations UI (`frontend/src/components/integrations/DeveloperIntegrations.tsx`):** Control plane tab for managing workspace API keys and testing signed webhook deliveries.