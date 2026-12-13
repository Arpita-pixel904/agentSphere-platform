# Assessment 04 – Deployment, Live API Integration & CI/CD

## Objective
Connect the Next.js frontend to the Express backend APIs with resilient fallback handling, configure automated GitHub Actions CI pipelines, and deploy the backend to **Render** and frontend to **Vercel**.

## Deployment Architecture
- **Backend (`render.yaml`):** Deployed on Render Web Service (`rootDir: backend`, health check `/api/v1/health`).
- **Frontend (`frontend/vercel.json`):** Deployed on Vercel (`Root Directory: frontend`) configured with `NEXT_PUBLIC_API_BASE_URL` pointing to the live Render API URL.
- **CI Pipeline (`.github/workflows/ci.yml`):** Runs `npm test` on both `backend/` and `frontend/` and verifies `next build` on every push to `main`.

## Smoke Test Verification Checklist
1. `GET <RENDER_URL>/api/v1/health` returns `{"status":"ok","service":"agentsphere-backend"}`.
2. Opening the Vercel URL displays the **Backend API Connected** indicator in the header.
3. Switching between `Acme FinTech Corp` and `Nova Health Systems` isolates agents, documents, and traces.
4. Saving an agent prompt increments its version and persists via `PATCH /api/v1/agents/:id`.