import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../../../");

describe("Assessment 09: Docker AI Infrastructure & Network Isolation", () => {
  it("defines all 6 containerized services in docker-compose.yml with health checks", () => {
    const compose = fs.readFileSync(path.join(rootDir, "docker-compose.yml"), "utf8");

    expect(compose).toContain("postgres:");
    expect(compose).toContain("redis:");
    expect(compose).toContain("inference-gateway:");
    expect(compose).toContain("backend:");
    expect(compose).toContain("worker:");
    expect(compose).toContain("frontend:");
    expect(compose).toContain("condition: service_healthy");
  });

  it("isolates stateful data stores and workers on an internal private Docker network", () => {
    const compose = fs.readFileSync(path.join(rootDir, "docker-compose.yml"), "utf8");

    expect(compose).toContain("agentsphere_private:");
    expect(compose).toContain("internal: true");
    expect(compose).toContain("agentsphere_public:");
  });

  it("includes production Dockerfiles for frontend, backend, and FastAPI inference gateway", () => {
    const frontendDockerfile = fs.readFileSync(
      path.join(rootDir, "frontend/Dockerfile"),
      "utf8"
    );
    const backendDockerfile = fs.readFileSync(
      path.join(rootDir, "backend/Dockerfile"),
      "utf8"
    );
    const gatewayDockerfile = fs.readFileSync(
      path.join(rootDir, "inference-gateway/Dockerfile"),
      "utf8"
    );

    expect(frontendDockerfile).toContain("npm run build");
    expect(backendDockerfile).toContain("HEALTHCHECK");
    expect(gatewayDockerfile).toContain("uvicorn");
    expect(gatewayDockerfile).toContain("HEALTHCHECK");
  });
});