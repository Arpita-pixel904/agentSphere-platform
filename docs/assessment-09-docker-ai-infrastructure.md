# Assessment 09 – Docker AI Infrastructure

## Objective
Containerize the complete **AgentSphere** stack — Next.js frontend, Express.js core API, Python FastAPI inference & vector gateway, asynchronous execution worker, PostgreSQL + pgvector, and Redis — with private bridge networking and service health checks.

## Network & Container Topology (`docker-compose.yml`)
- **Private Internal Network (`agentsphere_private`, `internal: true`):** Hosts `postgres` (`pgvector:pg16`), `redis` (`redis:7-alpine`), `inference-gateway` (FastAPI), `backend`, and `worker`. Database and Redis ports are never exposed to the public host network.
- **Public Bridge Network (`agentsphere_public`):** Exposes only the `frontend` (`3000`) and `backend` (`4000`) edge entrypoints.
- **Dependency Ordering:** `backend` and `worker` wait for `service_healthy` checks on `postgres`, `redis`, and `inference-gateway` before accepting traffic.

## Run Full Containerized Stack
```cmd
docker compose up --build -d
docker compose ps