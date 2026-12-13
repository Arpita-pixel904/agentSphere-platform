"use client";

import React, { useState } from "react";
import { Tenant } from "@/types/agentsphere";
import { apiRequest } from "@/lib/api/client";
import { CreditCard, CheckCircle2, Zap, ArrowUpRight } from "lucide-react";

interface BillingAndQuotasProps {
  tenant: Tenant;
  backendOnline: boolean;
  onPlanUpdated: (updatedTenant: Tenant) => void;
}

const PLANS: {
  name: Tenant["plan"];
  monthlyBaseInr: number;
  monthlyTokenQuota: number;
  ratePer1kInr: number;
  maxAgents: number;
  highlight: string;
}[] = [
  {
    name: "Starter",
    monthlyBaseInr: 2499,
    monthlyTokenQuota: 500000,
    ratePer1kInr: 0.45,
    maxAgents: 2,
    highlight: "Early teams & single-agent pilots",
  },
  {
    name: "Growth",
    monthlyBaseInr: 7999,
    monthlyTokenQuota: 1500000,
    ratePer1kInr: 0.35,
    maxAgents: 10,
    highlight: "Multi-agent workflows & RAG knowledge bases",
  },
  {
    name: "Enterprise",
    monthlyBaseInr: 24999,
    monthlyTokenQuota: 5000000,
    ratePer1kInr: 0.25,
    maxAgents: 50,
    highlight: "Dedicated RLS isolation, governance & priority SLA",
  },
];

export default function BillingAndQuotas({
  tenant,
  backendOnline,
  onPlanUpdated,
}: BillingAndQuotasProps) {
  const [upgrading, setUpgrading] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const activePlan = PLANS.find((p) => p.name === tenant.plan) || PLANS[0];
  const usageCostInr = Number(
    ((tenant.usedTokens / 1000) * activePlan.ratePer1kInr).toFixed(2)
  );
  const estimatedTotalInr = Number(
    (activePlan.monthlyBaseInr + usageCostInr).toFixed(2)
  );
  const utilizationPct = Math.min(
    100,
    Math.round((tenant.usedTokens / tenant.monthlyTokenQuota) * 100)
  );

  const handleSelectPlan = async (targetPlan: Tenant["plan"]) => {
    if (targetPlan === tenant.plan) return;
    setUpgrading(targetPlan);
    setNotice(null);

    const spec = PLANS.find((p) => p.name === targetPlan)!;

    try {
      if (backendOnline) {
        await apiRequest("/billing/upgrade", {
          method: "POST",
          tenantId: tenant.id,
          role: "owner",
          body: { targetPlan },
        });
      }

      onPlanUpdated({
        ...tenant,
        plan: targetPlan,
        monthlyTokenQuota: spec.monthlyTokenQuota,
      });
      setNotice(`Workspace switched to ${targetPlan} (${spec.monthlyTokenQuota.toLocaleString("en-IN")} tokens/mo).`);
    } finally {
      setUpgrading(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Active Billing Summary */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <CreditCard className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="text-lg font-semibold text-white">
                Tenant Billing & Metered Token Statement
              </h2>
              <p className="text-xs text-slate-400">
                Workspace: {tenant.name} ({tenant.id})
              </p>
            </div>
          </div>

          <span className="text-xs font-mono px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
            Active Tier: {tenant.plan}
          </span>
        </div>

        {notice && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
            <p className="text-xs text-slate-400">Monthly Quota Utilization</p>
            <p className="text-2xl font-bold text-white mt-1">{utilizationPct}%</p>
            <p className="text-xs text-slate-500 mt-1">
              {tenant.usedTokens.toLocaleString("en-IN")} /{" "}
              {tenant.monthlyTokenQuota.toLocaleString("en-IN")} tokens
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
            <p className="text-xs text-slate-400">Metered Token Usage Charge</p>
            <p className="text-2xl font-bold text-white mt-1">
              ₹{usageCostInr.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Rate: ₹{activePlan.ratePer1kInr} per 1,000 tokens
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
            <p className="text-xs text-slate-400">Estimated Cycle Invoice</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1">
              ₹{estimatedTotalInr.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Includes ₹{activePlan.monthlyBaseInr.toLocaleString("en-IN")} platform base
            </p>
          </div>
        </div>
      </div>

      {/* Plan Comparison & Upgrade Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PLANS.map((plan) => {
          const isCurrent = plan.name === tenant.plan;
          return (
            <div
              key={plan.name}
              className={`rounded-xl p-6 border flex flex-col justify-between space-y-5 ${
                isCurrent
                  ? "bg-indigo-950/30 border-indigo-500/60"
                  : "bg-slate-900 border-slate-800"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                  {isCurrent && (
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-600 text-white font-medium">
                      Current Plan
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400">{plan.highlight}</p>
                <p className="text-2xl font-bold text-white">
                  ₹{plan.monthlyBaseInr.toLocaleString("en-IN")}
                  <span className="text-xs font-normal text-slate-400"> / month</span>
                </p>
                <ul className="space-y-1.5 text-xs text-slate-300 pt-2 border-t border-slate-800">
                  <li className="flex items-center gap-2">
                    <Zap className="w-3.5 h-3.5 text-indigo-400" />
                    {plan.monthlyTokenQuota.toLocaleString("en-IN")} included tokens/mo
                  </li>
                  <li>• ₹{plan.ratePer1kInr} per 1K metered tokens</li>
                  <li>• Up to {plan.maxAgents} isolated workspace agents</li>
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || upgrading === plan.name}
                onClick={() => handleSelectPlan(plan.name)}
                className={`w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-medium transition ${
                  isCurrent
                    ? "bg-slate-800 text-slate-400 cursor-default"
                    : "bg-indigo-600 hover:bg-indigo-500 text-white"
                }`}
              >
                {isCurrent ? (
                  "Active Workspace Plan"
                ) : (
                  <>
                    Switch to {plan.name}
                    <ArrowUpRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}