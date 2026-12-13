import crypto from "node:crypto";
import { store } from "../store/memoryStore.js";

function ensureComplianceStore() {
  if (!store.compliancePolicies) {
    store.compliancePolicies = {
      "tenant-acme-01": {
        tenantId: "tenant-acme-01",
        dataResidencyRegion: "ap-south-1 (Mumbai)",
        frameworks: ["DPDP-IN-2023", "SOC2-Type2", "ISO-27001"],
        piiRedactionEnforced: true,
        humanApprovalMandatoryForHighRisk: true,
        auditRetentionDays: 365,
        updatedAt: "2026-12-13T18:00:00.000Z",
      },
      "tenant-nova-02": {
        tenantId: "tenant-nova-02",
        dataResidencyRegion: "ap-south-1 (Mumbai)",
        frameworks: ["HIPAA", "DPDP-IN-2023"],
        piiRedactionEnforced: true,
        humanApprovalMandatoryForHighRisk: true,
        auditRetentionDays: 730,
        updatedAt: "2026-12-13T18:05:00.000Z",
      },
    };
  }

  if (!store.auditLedger) {
    store.auditLedger = [];
    appendComplianceEvent({
      tenantId: "tenant-acme-01",
      actorRole: "owner",
      action: "TENANT_POLICY_INITIALIZED",
      resource: "compliance/tenant-acme-01",
      outcome: "ALLOWED",
    });
    appendComplianceEvent({
      tenantId: "tenant-nova-02",
      actorRole: "admin",
      action: "TENANT_POLICY_INITIALIZED",
      resource: "compliance/tenant-nova-02",
      outcome: "ALLOWED",
    });
  }

  return {
    policies: store.compliancePolicies,
    ledger: store.auditLedger,
  };
}

function computeEntryHash(entry, previousHash) {
  const canonical = JSON.stringify({
    id: entry.id,
    tenantId: entry.tenantId,
    actorRole: entry.actorRole,
    action: entry.action,
    resource: entry.resource,
    outcome: entry.outcome,
    timestamp: entry.timestamp,
    previousHash,
  });
  return crypto.createHash("sha256").update(canonical).digest("hex");
}

export function appendComplianceEvent({
  tenantId,
  actorRole = "operator",
  action,
  resource,
  outcome = "ALLOWED",
}) {
  const { ledger } = ensureComplianceStore();
  const tenantEntries = ledger.filter((e) => e.tenantId === tenantId);
  const previousHash =
    tenantEntries.length > 0
      ? tenantEntries[0].entryHash
      : "0".repeat(64);

  const baseEntry = {
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    tenantId,
    actorRole,
    action,
    resource,
    outcome,
    timestamp: new Date().toISOString(),
    previousHash,
  };

  const entryHash = computeEntryHash(baseEntry, previousHash);
  const fullEntry = { ...baseEntry, entryHash };
  ledger.unshift(fullEntry);
  return fullEntry;
}

export function getTenantCompliancePolicy(tenantId) {
  const { policies } = ensureComplianceStore();
  if (!policies[tenantId]) {
    policies[tenantId] = {
      tenantId,
      dataResidencyRegion: "ap-south-1 (Mumbai)",
      frameworks: ["DPDP-IN-2023"],
      piiRedactionEnforced: true,
      humanApprovalMandatoryForHighRisk: true,
      auditRetentionDays: 365,
      updatedAt: new Date().toISOString(),
    };
  }
  return policies[tenantId];
}

export function updateTenantCompliancePolicy({ tenantId, actorRole, updates }) {
  const policy = getTenantCompliancePolicy(tenantId);
  Object.assign(policy, updates, { updatedAt: new Date().toISOString() });

  appendComplianceEvent({
    tenantId,
    actorRole,
    action: "COMPLIANCE_POLICY_UPDATED",
    resource: `compliance/${tenantId}`,
    outcome: "ALLOWED",
  });

  return policy;
}

export function listTenantAuditLedger(tenantId) {
  const { ledger } = ensureComplianceStore();
  return ledger.filter((e) => e.tenantId === tenantId);
}

export function verifyTenantAuditChain(tenantId) {
  const entriesNewestFirst = listTenantAuditLedger(tenantId);
  const chronological = [...entriesNewestFirst].reverse();

  let expectedPrevHash = "0".repeat(64);
  for (let i = 0; i < chronological.length; i++) {
    const item = chronological[i];
    if (item.previousHash !== expectedPrevHash) {
      return {
        valid: false,
        checkedEntries: chronological.length,
        brokenAtId: item.id,
      };
    }
    const recalculated = computeEntryHash(item, expectedPrevHash);
    if (recalculated !== item.entryHash) {
      return {
        valid: false,
        checkedEntries: chronological.length,
        brokenAtId: item.id,
      };
    }
    expectedPrevHash = item.entryHash;
  }

  return {
    valid: true,
    checkedEntries: chronological.length,
    headHash: expectedPrevHash,
    verifiedAt: new Date().toISOString(),
  };
}

export function exportTenantAuditCsv(tenantId) {
  const entries = listTenantAuditLedger(tenantId);
  const header = "id,tenantId,timestamp,actorRole,action,resource,outcome,entryHash";
  const rows = entries.map((e) =>
    [
      e.id,
      e.tenantId,
      e.timestamp,
      e.actorRole,
      e.action,
      `"${String(e.resource).replace(/"/g, '""')}"`,
      e.outcome,
      e.entryHash,
    ].join(",")
  );
  return [header, ...rows].join("\n");
}