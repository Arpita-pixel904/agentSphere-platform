# Assessment 06 – AI Engineering, Grounded RAG, Guardrails & Evaluation Suite

## Objective
Upgrade **AgentSphere** with overlapping document chunking, cosine-similarity tenant-scoped citation retrieval, PII redaction, prompt-injection rule engines, structured output validation, and an automated golden-dataset evaluation benchmark.

## Key Modules
- **RAG Engine (`backend/src/services/ragEngine.js`):** Splits tenant knowledge into overlapping chunks and ranks citations strictly within `tenantId` boundaries.
- **Guardrails & PII Sanitizer (`backend/src/services/guardrails.js`):** Strips emails, Indian mobile numbers, and 12-digit IDs before logging/inference, detects prompt injection attacks (`INJ-01`–`INJ-04`), and validates structured JSON response schemas.
- **Evaluation Benchmark (`GET /api/v1/evals/benchmark`, `POST /api/v1/evals/retrieve`):** Automated test harness measuring grounded retrieval accuracy, cross-tenant zero-leakage, injection defense, and PII redaction pass rates.