# Assessment 07 – End-to-End Integration & AI Playground / Eval Studio UI

## Objective
Unify the full multi-tenant **AgentSphere** stack by adding an interactive **Playground & Eval Studio** tab to the Next.js control plane and verifying the complete end-to-end AI lifecycle via automated integration tests.

## Deliverables
- **Playground & Eval Studio UI (`frontend/src/components/playground/PlaygroundAndEval.tsx`):**
  - Live prompt execution against the active tenant's agent and scoped tool registry.
  - One-click adversarial prompt injection test sample to observe real-time policy blocking.
  - Interactive golden-dataset benchmark runner displaying pass rates and per-case latency.
- **End-to-End Lifecycle Test Suite (`backend/src/__tests__/e2eFlow.test.js`):**
  - Tests tenant document ingestion, PII masking, grounded citation retrieval, cross-tenant zero-leakage, and telemetry metrics in a single flow.