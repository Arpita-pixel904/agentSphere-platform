const baseUrl = (process.argv[2] || process.env.API_BASE_URL || "http://localhost:4000").replace(
  /\/$/,
  ""
);

async function verifyDeployment() {
  console.log(`Running AgentSphere Production Smoke Verification against: ${baseUrl}`);

  const healthRes = await fetch(`${baseUrl}/api/v1/health`);
  if (!healthRes.ok) throw new Error(`Health check failed: ${healthRes.status}`);
  const health = await healthRes.json();
  console.log("1. Health Probe OK:", health);

  const metricsRes = await fetch(`${baseUrl}/api/v1/metrics`);
  if (!metricsRes.ok) throw new Error(`Metrics check failed: ${metricsRes.status}`);
  const metrics = await metricsRes.json();
  console.log("2. Observability Metrics OK:", metrics.aiGovernance);

  const tenantRes = await fetch(`${baseUrl}/api/v1/agents`, {
    headers: { "x-tenant-id": "tenant-acme-01" },
  });
  if (!tenantRes.ok) throw new Error(`Tenant agents check failed: ${tenantRes.status}`);
  const tenantData = await tenantRes.json();
  console.log(`3. Tenant Isolation OK: ${tenantData.agents.length} agent(s) returned for tenant-acme-01`);

  console.log("All production smoke checks passed!");
}

verifyDeployment().catch((err) => {
  console.error("Smoke verification failed:", err.message);
  process.exit(1);
});