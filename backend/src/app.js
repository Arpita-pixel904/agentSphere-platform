import express from "express";
import cors from "cors";
import helmet from "helmet";

import { requestTracer } from "./middleware/observability.js";
import { createTenantRateLimiter } from "./middleware/rateLimiter.js";

import tenantRoutes from "./routes/tenants.js";
import agentRoutes from "./routes/agents.js";
import workflowRoutes from "./routes/workflows.js";
import knowledgeRoutes from "./routes/knowledge.js";
import executionRoutes from "./routes/executions.js";
import metricsRoutes from "./routes/metrics.js";
import evalRoutes from "./routes/evals.js";
import promptRoutes from "./routes/prompts.js";
import billingRoutes from "./routes/billing.js";
import integrationRoutes from "./routes/integrations.js";
import drRoutes from "./routes/dr.js";
import complianceRoutes from "./routes/compliance.js";
import orchestrateRoutes from "./routes/orchestrate.js";

const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
    exposedHeaders: ["X-Request-Id", "X-RateLimit-Limit", "X-RateLimit-Remaining"],
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(requestTracer);
app.use("/api/v1", createTenantRateLimiter());

app.get("/api/v1/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "agentsphere-backend",
    version: "1.9.0",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/v1/metrics", metricsRoutes);
app.use("/api/v1/evals", evalRoutes);
app.use("/api/v1/prompts", promptRoutes);
app.use("/api/v1/billing", billingRoutes);
app.use("/api/v1/integrations", integrationRoutes);
app.use("/api/v1/dr", drRoutes);
app.use("/api/v1/compliance", complianceRoutes);
app.use("/api/v1/orchestrate", orchestrateRoutes);
app.use("/api/v1/tenants", tenantRoutes);
app.use("/api/v1/agents", agentRoutes);
app.use("/api/v1/workflows", workflowRoutes);
app.use("/api/v1/knowledge", knowledgeRoutes);
app.use("/api/v1/executions", executionRoutes);

app.use((req, res) => {
  res.status(404).json({
    error: "ROUTE_NOT_FOUND",
    message: `No route matches ${req.method} ${req.originalUrl}`,
    requestId: req.requestId,
  });
});

app.use((err, req, res, _next) => {
  const status = err.statusCode || 500;
  res.status(status).json({
    error: err.code || "INTERNAL_SERVER_ERROR",
    message: err.message || "Unexpected server error",
    requestId: req.requestId,
  });
});

export default app;