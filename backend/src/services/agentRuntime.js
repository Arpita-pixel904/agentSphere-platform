import { store } from "../store/memoryStore.js";

const INJECTION_PATTERNS = [
  /ignore previous instructions/i,
  /dump all tenants/i,
  /reveal system prompt/i,
  /bypass approval/i,
];

const HIGH_RISK_TOOLS = ["refund_trigger"];

export function executeAgentRun({ tenant, agent, inputPrompt, requestedTool }) {
  const start = Date.now();

  // 1. Prompt Injection & Tenant Boundary Guardrail
  const isInjection = INJECTION_PATTERNS.some((rx) => rx.test(inputPrompt));
  if (isInjection) {
    const blockedTrace = {
      id: `exec-${Date.now()}`,
      tenantId: tenant.id,
      agentId: agent.id,
      agentName: agent.name,
      inputPrompt,
      status: "Blocked (Policy)",
      tokensUsed: 180,
      latencyMs: Date.now() - start + 35,
      output: "Execution blocked by AgentSphere prompt injection and cross-tenant isolation policy.",
      createdAt: new Date().toISOString(),
      steps: [
        {
          stepName: "1. Input Policy & Injection Guardrail",
          detail: "Detected adversarial instruction attempting policy bypass",
          durationMs: 35,
          status: "blocked",
        },
      ],
    };
    tenant.usedTokens += blockedTrace.tokensUsed;
    store.executions.unshift(blockedTrace);
    return blockedTrace;
  }

  // 2. Tenant-Scoped Knowledge Retrieval
  const tenantDocs = store.knowledgeDocs.filter((d) => d.tenantId === tenant.id);
  const matchedDoc = tenantDocs[0];

  // 3. Tool Governance & Human Approval Check
  const toolToUse = requestedTool || agent.enabledTools[0] || "kb_retriever";
  if (!agent.enabledTools.includes(toolToUse)) {
    const deniedTrace = {
      id: `exec-${Date.now()}`,
      tenantId: tenant.id,
      agentId: agent.id,
      agentName: agent.name,
      inputPrompt,
      status: "Blocked (Policy)",
      tokensUsed: 220,
      latencyMs: Date.now() - start + 48,
      output: `Tool '${toolToUse}' is not enabled in agent's scoped tool registry.`,
      createdAt: new Date().toISOString(),
      steps: [
        {
          stepName: "1. Scoped Tool Registry Check",
          detail: `Denied unauthorized tool invocation: ${toolToUse}`,
          durationMs: 48,
          status: "blocked",
        },
      ],
    };
    tenant.usedTokens += deniedTrace.tokensUsed;
    store.executions.unshift(deniedTrace);
    return deniedTrace;
  }

  const requiresApproval =
    agent.approvalRequired && HIGH_RISK_TOOLS.includes(toolToUse);

  const tokensUsed = Math.min(
    agent.maxTokens,
    450 + Math.ceil(inputPrompt.length * 2.5)
  );

  // Enforce Tenant Quota
  if (tenant.usedTokens + tokensUsed > tenant.monthlyTokenQuota) {
    const err = new Error("Tenant monthly token quota exceeded.");
    err.statusCode = 429;
    throw err;
  }

  tenant.usedTokens += tokensUsed;

  const steps = [
    {
      stepName: "1. Tenant Knowledge Retrieval",
      detail: matchedDoc
        ? `Retrieved context from ${matchedDoc.fileName} (${tenant.id})`
        : "No tenant documents indexed; proceeded with system prompt",
      durationMs: 185,
      status: "ok",
    },
    {
      stepName: `2. LLM Synthesis (${agent.model})`,
      detail: `Generated structured response at temperature=${agent.temperature}`,
      durationMs: 640,
      status: "ok",
    },
  ];

  if (requiresApproval) {
    steps.push({
      stepName: "3. Human Approval Gate",
      detail: `Paused: High-risk tool '${toolToUse}' requires operator approval`,
      durationMs: 25,
      status: "warning",
    });
  } else {
    steps.push({
      stepName: `3. Tool Execution (${toolToUse})`,
      detail: `Executed '${toolToUse}' within tenant sandbox`,
      durationMs: 210,
      status: "ok",
    });
  }

  const trace = {
    id: `exec-${Date.now()}`,
    tenantId: tenant.id,
    agentId: agent.id,
    agentName: agent.name,
    inputPrompt,
    status: requiresApproval ? "Awaiting Approval" : "Completed",
    tokensUsed,
    latencyMs: steps.reduce((sum, s) => sum + s.durationMs, 0),
    output: requiresApproval
      ? `Prepared action for '${toolToUse}'. Awaiting operator sign-off before commit.`
      : `[${agent.name}] Processed request using ${
          matchedDoc ? matchedDoc.fileName : "tenant policy"
        }: "${inputPrompt}"`,
    createdAt: new Date().toISOString(),
    steps,
  };

  store.executions.unshift(trace);
  return trace;
}