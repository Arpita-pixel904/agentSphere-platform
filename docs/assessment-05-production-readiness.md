# Assessment 05 – Production Readiness, Observability & Security Hardening

## Objective
Harden **AgentSphere** for production multi-tenant traffic with per-tenant rate limiting, request tracing (`X-Request-Id`), AI governance telemetry (`/api/v1/metrics`), security headers, and automated post-deploy smoke verification.

## Production Controls Implemented
- **Per-Tenant Sliding-Window Rate Limiter (`backend/src/middleware/rateLimiter.js`):** Isolates request quotas per `x-tenant-id` so noisy tenants cannot degrade performance for other organizations (`429 RATE_LIMIT_EXCEEDED`).
- **Observability & Telemetry (`backend/src/middleware/observability.js`, `GET /api/v1/metrics`):** Tracks total HTTP requests, error rates, rolling average latency, policy blocks, pending approvals, and platform-wide token utilization.
- **Security Hardening:** Strips `X-Powered-By`, enforces `helmet` security headers, bounds JSON payloads to `1mb`, and returns structured JSON errors with correlation IDs.
- **Post-Deploy Smoke Runner (`backend/src/scripts/smokeVerify.js`):** Validates `/api/v1/health`, `/api/v1/metrics`, and tenant-scoped agent retrieval against live cloud deployments.

## Run Production Smoke Check
```cmd
cd backend
node src/scripts/smokeVerify.js https://<your-render-service>.onrender.com