import { store } from "../store/memoryStore.js";

export const PLAN_CATALOG = {
  Starter: {
    name: "Starter",
    monthlyBaseInr: 2499,
    monthlyTokenQuota: 500000,
    ratePer1kTokensInr: 0.45,
    maxAgents: 2,
  },
  Growth: {
    name: "Growth",
    monthlyBaseInr: 7999,
    monthlyTokenQuota: 1500000,
    ratePer1kTokensInr: 0.35,
    maxAgents: 10,
  },
  Enterprise: {
    name: "Enterprise",
    monthlyBaseInr: 24999,
    monthlyTokenQuota: 5000000,
    ratePer1kTokensInr: 0.25,
    maxAgents: 50,
  },
};

export function generateTenantBillingSummary(tenant) {
  const planSpec = PLAN_CATALOG[tenant.plan] || PLAN_CATALOG.Starter;
  const tenantExecutions = store.executions.filter((e) => e.tenantId === tenant.id);
  const meteredTokens = tenantExecutions.reduce(
    (sum, e) => sum + (Number(e.tokensUsed) || 0),
    0
  );

  const effectiveUsedTokens = Math.max(tenant.usedTokens, meteredTokens);
  const usageCostInr = Number(
    ((effectiveUsedTokens / 1000) * planSpec.ratePer1kTokensInr).toFixed(2)
  );
  const totalEstimatedBillInr = Number(
    (planSpec.monthlyBaseInr + usageCostInr).toFixed(2)
  );
  const utilizationPct = Number(
    Math.min(100, (effectiveUsedTokens / tenant.monthlyTokenQuota) * 100).toFixed(2)
  );

  return {
    tenantId: tenant.id,
    tenantName: tenant.name,
    plan: planSpec.name,
    billingCycle: "2026-12",
    quota: {
      monthlyTokenQuota: tenant.monthlyTokenQuota,
      usedTokens: effectiveUsedTokens,
      remainingTokens: Math.max(0, tenant.monthlyTokenQuota - effectiveUsedTokens),
      utilizationPct,
      maxAgents: planSpec.maxAgents,
    },
    chargesInr: {
      baseSubscription: planSpec.monthlyBaseInr,
      ratePer1kTokens: planSpec.ratePer1kTokensInr,
      meteredTokenUsage: usageCostInr,
      totalEstimated: totalEstimatedBillInr,
    },
    executionCount: tenantExecutions.length,
    generatedAt: new Date().toISOString(),
  };
}

export function upgradeTenantPlan({ tenant, targetPlan }) {
  const planSpec = PLAN_CATALOG[targetPlan];
  if (!planSpec) {
    const err = new Error(`Unsupported plan '${targetPlan}'.`);
    err.statusCode = 400;
    err.code = "INVALID_PLAN";
    throw err;
  }

  tenant.plan = planSpec.name;
  tenant.monthlyTokenQuota = planSpec.monthlyTokenQuota;

  return generateTenantBillingSummary(tenant);
}