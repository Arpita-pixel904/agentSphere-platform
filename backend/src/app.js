import express from "express";
import cors from "cors";
import helmet from "helmet";

import tenantRoutes from "./routes/tenants.js";
import agentRoutes from "./routes/agents.js";
import workflowRoutes from "./routes/workflows.js";
import knowledgeRoutes from "./routes/knowledge.js";
import executionRoutes from "./routes/executions.js";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/v1/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "agentsphere-backend",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/v1/tenants", tenantRoutes);
app.use("/api/v1/agents", agentRoutes);
app.use("/api/v1/workflows", workflowRoutes);
app.use("/api/v1/knowledge", knowledgeRoutes);
app.use("/api/v1/executions", executionRoutes);

// Centralized Error Handler
app.use((err, _req, res, _next) => {
  const status = err.statusCode || 500;
  res.status(status).json({
    error: err.code || "INTERNAL_SERVER_ERROR",
    message: err.message || "Unexpected server error",
  });
});

export default app;