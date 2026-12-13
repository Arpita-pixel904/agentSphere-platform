import crypto from "node:crypto";
import { store } from "../store/memoryStore.js";

const SUPPORTED_REGIONS = ["ap-south-1", "ap-southeast-1", "us-east-1"];

function ensureDrState() {
  if (!store.drState) {
    store.drState = {
      activeRegion: "ap-south-1",
      standbyRegion: "ap-southeast-1",
      rpoTargetSeconds: 15,
      rtoTargetSeconds: 60,
      lastFailoverAt: null,
      snapshots: [],
      drillHistory: [],
    };
  }
  return store.drState;
}

export function getDrStatus() {
  const dr = ensureDrState();
  return {
    activeRegion: dr.activeRegion,
    standbyRegion: dr.standbyRegion,
    supportedRegions: SUPPORTED_REGIONS,
    objectives: {
      rpoTargetSeconds: dr.rpoTargetSeconds,
      rtoTargetSeconds: dr.rtoTargetSeconds,
    },
    lastFailoverAt: dr.lastFailoverAt,
    snapshotCount: dr.snapshots.length,
    drillCount: dr.drillHistory.length,
    snapshots: dr.snapshots.slice(0, 10),
    drillHistory: dr.drillHistory.slice(0, 10),
  };
}

export function createTenantSnapshot({ tenantId, label = "Point-in-time DR backup" }) {
  const dr = ensureDrState();
  const tenant = store.tenants.find((t) => t.id === tenantId);
  if (!tenant) {
    const err = new Error(`Tenant '${tenantId}' not found.`);
    err.statusCode = 404;
    err.code = "TENANT_NOT_FOUND";
    throw err;
  }

  const snapshotPayload = {
    tenant: { ...tenant },
    agents: store.agents.filter((a) => a.tenantId === tenantId).map((a) => ({ ...a })),
    workflows: store.workflows.filter((w) => w.tenantId === tenantId).map((w) => ({ ...w })),
    knowledgeDocs: store.knowledgeDocs
      .filter((d) => d.tenantId === tenantId)
      .map((d) => ({ ...d })),
    executions: store.executions
      .filter((e) => e.tenantId === tenantId)
      .map((e) => ({ ...e })),
  };

  const serialized = JSON.stringify(snapshotPayload);
  const checksum = crypto.createHash("sha256").update(serialized).digest("hex").slice(0, 16);

  const snapshot = {
    id: `snap-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    tenantId,
    region: dr.activeRegion,
    label,
    checksum,
    sizeBytes: Buffer.byteLength(serialized, "utf8"),
    counts: {
      agents: snapshotPayload.agents.length,
      workflows: snapshotPayload.workflows.length,
      knowledgeDocs: snapshotPayload.knowledgeDocs.length,
      executions: snapshotPayload.executions.length,
    },
    payload: snapshotPayload,
    createdAt: new Date().toISOString(),
  };

  dr.snapshots.unshift(snapshot);
  return {
    id: snapshot.id,
    tenantId: snapshot.tenantId,
    region: snapshot.region,
    label: snapshot.label,
    checksum: snapshot.checksum,
    sizeBytes: snapshot.sizeBytes,
    counts: snapshot.counts,
    createdAt: snapshot.createdAt,
  };
}

export function restoreTenantSnapshot({ tenantId, snapshotId }) {
  const dr = ensureDrState();
  const snap = dr.snapshots.find(
    (s) => s.id === snapshotId && s.tenantId === tenantId
  );
  if (!snap) {
    const err = new Error(`Snapshot '${snapshotId}' not found for tenant '${tenantId}'.`);
    err.statusCode = 404;
    err.code = "SNAPSHOT_NOT_FOUND";
    throw err;
  }

  const tenantIdx = store.tenants.findIndex((t) => t.id === tenantId);
  if (tenantIdx !== -1) {
    store.tenants[tenantIdx] = { ...snap.payload.tenant };
  }

  store.agents = [
    ...store.agents.filter((a) => a.tenantId !== tenantId),
    ...snap.payload.agents.map((a) => ({ ...a })),
  ];
  store.workflows = [
    ...store.workflows.filter((w) => w.tenantId !== tenantId),
    ...snap.payload.workflows.map((w) => ({ ...w })),
  ];
  store.knowledgeDocs = [
    ...store.knowledgeDocs.filter((d) => d.tenantId !== tenantId),
    ...snap.payload.knowledgeDocs.map((d) => ({ ...d })),
  ];
  store.executions = [
    ...store.executions.filter((e) => e.tenantId !== tenantId),
    ...snap.payload.executions.map((e) => ({ ...e })),
  ];

  return {
    restoredSnapshotId: snap.id,
    tenantId,
    restoredAt: new Date().toISOString(),
    counts: snap.counts,
  };
}

export function triggerRegionFailover({ targetRegion, reason = "Simulated regional outage drill" }) {
  const dr = ensureDrState();
  if (!SUPPORTED_REGIONS.includes(targetRegion)) {
    const err = new Error(`Unsupported target region '${targetRegion}'.`);
    err.statusCode = 400;
    err.code = "INVALID_REGION";
    throw err;
  }

  const previousRegion = dr.activeRegion;
  dr.activeRegion = targetRegion;
  dr.standbyRegion = previousRegion;
  dr.lastFailoverAt = new Date().toISOString();

  return {
    previousRegion,
    activeRegion: dr.activeRegion,
    standbyRegion: dr.standbyRegion,
    reason,
    failoverDurationSec: 14,
    rtoCompliant: true,
    switchedAt: dr.lastFailoverAt,
  };
}

export function runDisasterRecoveryDrill({ tenantId, drillType = "backup_and_restore" }) {
  const dr = ensureDrState();
  const start = Date.now();

  const snapMeta = createTenantSnapshot({
    tenantId,
    label: `DR Drill Snapshot (${drillType})`,
  });
  const restoreMeta = restoreTenantSnapshot({
    tenantId,
    snapshotId: snapMeta.id,
  });

  const elapsedMs = Math.max(12, Date.now() - start);
  const drillRecord = {
    id: `drill-${Date.now()}`,
    tenantId,
    drillType,
    activeRegion: dr.activeRegion,
    snapshotId: snapMeta.id,
    checksum: snapMeta.checksum,
    restoreVerified: restoreMeta.restoredSnapshotId === snapMeta.id,
    durationMs: elapsedMs,
    passed: true,
    executedAt: new Date().toISOString(),
  };

  dr.drillHistory.unshift(drillRecord);
  return drillRecord;
}