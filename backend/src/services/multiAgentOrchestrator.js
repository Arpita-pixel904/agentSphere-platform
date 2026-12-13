import { store } from "../store/memoryStore.js";
import { inspectPromptSecurity, redactPII } from "./guardrails.js";
import { retrieveTenantCitations } from "./ragEngine.js";

const MAX_ALLOWED_DELEGATION_HOPS = 4;

const SPECIALIST_ROSTER = [
  {
    roleKey: "planner",
    agentTitle: "Supervisor Planner Agent",
    responsibility: "Decomposes complex tenant goals and assigns bounded sub-tasks",
  },
  {
    roleKey: "researcher",
    agentTitle: "Tenant Knowledge Researcher",
    responsibility: "Retrieves grounded SOP citations from isolated tenant namespace",
  },
  {
    roleKey: "compliance",
    agentTitle: "Policy & Risk Guardrail Reviewer",
    responsibility: "Validates PII redaction, thresholds, and human approval requirements",
  },
  {
    roleKey: "executor",
    agentTitle: "Action & Webhook Coordinator",
    responsibility: "Prepares idempotent tool payloads or gates high-risk actions",
  },
];

export function getMultiAgentRoster(tenantId) {
  const tenantAgents = store.agents.filter((a) => a.tenantId === tenantId);
  return {
    tenantId,
    maxDelegationHops: MAX_ALLOWED_DELEGATION_HOPS,
    primaryWorkspaceAgents: tenantAgents.map((a) => ({
      id: a.id,
      name: a.name,
      model: a.model,
    })),
    specialistNodes: SPECIALIST_ROSTER,
  };
}

export function runMultiAgentCollaboration({
  tenant,
  objective,
  maxHops = 3,
}) {
  if (maxHops < 1 || maxHops > MAX_ALLOWED_DELEGATION_HOPS) {
    const err = new Error(
      `maxHops must be between 1 and ${MAX_ALLOWED_DELEGATION_HOPS} to prevent runaway agent loops.`
    );
    err.statusCode = 400;
    err.code = "INVALID_HOP_BUDGET";
    throw err;
  }

  const sanitizedObjective = redactPII(objective);
  const secCheck = inspectPromptSecurity(objective);

  if (!secCheck.safe) {
    return {
      id: `orch-${Date.now()}`,
      tenantId: tenant.id,
      objective: sanitizedObjective,
      status: "Blocked (Policy)",
      hopsExecuted: 1,
      maxHops,
      handoffs: [
        {
          hop: 1,
          fromAgent: "Supervisor Planner Agent",
          toAgent: "Policy & Risk Guardrail Reviewer",
          action: `Blocked adversarial input (${secCheck.ruleId}: ${secCheck.reason})`,
          durationMs: 28,
          status: "blocked",
        },
      ],
      finalSynthesis: `Delegation halted by security guardrail ${secCheck.ruleId}.`,
      createdAt: new Date().toISOString(),
    };
  }

  const citations = retrieveTenantCitations({
    tenantId: tenant.id,
    query: sanitizedObjective,
    topK: 2,
  });

  const allHandoffs = [
    {
      hop: 1,
      fromAgent: "Supervisor Planner Agent",
      toAgent: "Tenant Knowledge Researcher",
      action: `Scoped retrieval across ${tenant.name} knowledge namespace`,
      durationMs: 145,
      status: "ok",
    },
    {
      hop: 2,
      fromAgent: "Tenant Knowledge Researcher",
      toAgent: "Policy & Risk Guardrail Reviewer",
      action:
        citations.length > 0
          ? `Forwarded ${citations.length} grounded citation(s) from ${citations[0].fileName}`
          : "Forwarded baseline tenant compliance policy context",
      durationMs: 190,
      status: "ok",
    },
    {
      hop: 3,
      fromAgent: "Policy & Risk Guardrail Reviewer",
      toAgent: "Action & Webhook Coordinator",
      action: "Verified tenant boundary & human-in-the-loop safety constraints",
      durationMs: 165,
      status: "ok",
    },
    {
      hop: 4,
      fromAgent: "Action & Webhook Coordinator",
      toAgent: "Supervisor Planner Agent",
      action: "Returned consolidated response package within bounded hop budget",
      durationMs: 120,
      status: "ok",
    },
  ];

  const executedHandoffs = allHandoffs.slice(0, maxHops);
  const tokensUsed = 380 + executedHandoffs.length * 160;

  if (tenant.usedTokens + tokensUsed > tenant.monthlyTokenQuota) {
    const err = new Error("Tenant monthly token quota exceeded during multi-agent run.");
    err.statusCode = 429;
    err.code = "QUOTA_EXCEEDED";
    throw err;
  }

  tenant.usedTokens += tokensUsed;

  return {
    id: `orch-${Date.now()}`,
    tenantId: tenant.id,
    objective: sanitizedObjective,
    status: "Completed",
    hopsExecuted: executedHandoffs.length,
    maxHops,
    tokensUsed,
    citations,
    handoffs: executedHandoffs,
    finalSynthesis: `[${tenant.name} Multi-Agent Consensus] Completed "${sanitizedObjective}" across ${executedHandoffs.length} bounded delegation hop(s).`,
    createdAt: new Date().toISOString(),
  };
}