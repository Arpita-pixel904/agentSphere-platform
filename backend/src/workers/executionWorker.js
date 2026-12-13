import "dotenv/config";

const GATEWAY_URL = process.env.INFERENCE_GATEWAY_URL || "http://localhost:8000";
const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";
const POLL_INTERVAL_MS = Number(process.env.WORKER_POLL_INTERVAL_MS) || 15000;

async function checkWorkerDependencies() {
  try {
    const res = await fetch(`${GATEWAY_URL}/health`);
    const gatewayOk = res.ok;
    console.log(
      `[AgentSphere Worker] Heartbeat OK | gateway=${gatewayOk ? "connected" : "degraded"} | redis=${REDIS_URL}`
    );
  } catch (err) {
    console.warn(`[AgentSphere Worker] Gateway unreachable (${err.message}); retrying next cycle.`);
  }
}

console.log("AgentSphere Asynchronous Workflow Worker initialized.");
checkWorkerDependencies();
setInterval(checkWorkerDependencies, POLL_INTERVAL_MS);