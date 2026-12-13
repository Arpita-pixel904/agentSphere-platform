import { Router } from "express";
import { z } from "zod";
import { requireTenantContext, requireWriteRole } from "../middleware/tenantAuth.js";
import {
  createTenantSnapshot,
  getDrStatus,
  restoreTenantSnapshot,
  runDisasterRecoveryDrill,
  triggerRegionFailover,
} from "../services/disasterRecovery.js";

const router = Router();
router.use(requireTenantContext);

const snapshotCreateSchema = z.object({
  label: z.string().min(3).max(120).optional(),
});

const restoreSchema = z.object({
  snapshotId: z.string().min(3),
});

const failoverSchema = z.object({
  targetRegion: z.enum(["ap-south-1", "ap-southeast-1", "us-east-1"]),
  reason: z.string().min(3).max(200).optional(),
});

const drillSchema = z.object({
  drillType: z.enum(["backup_and_restore", "region_failover_check"]).optional(),
});

router.get("/status", (_req, res) => {
  res.json({ dr: getDrStatus() });
});

router.post("/snapshots", requireWriteRole, (req, res, next) => {
  try {
    const parsed = snapshotCreateSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.issues });
    }
    const snapshot = createTenantSnapshot({
      tenantId: req.tenant.id,
      label: parsed.data.label,
    });
    res.status(201).json({ snapshot });
  } catch (err) {
    next(err);
  }
});

router.post("/snapshots/restore", requireWriteRole, (req, res, next) => {
  try {
    const parsed = restoreSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.issues });
    }
    const result = restoreTenantSnapshot({
      tenantId: req.tenant.id,
      snapshotId: parsed.data.snapshotId,
    });
    res.json({ restore: result });
  } catch (err) {
    next(err);
  }
});

router.post("/failover", requireWriteRole, (req, res, next) => {
  try {
    const parsed = failoverSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.issues });
    }
    const failover = triggerRegionFailover({
      targetRegion: parsed.data.targetRegion,
      reason: parsed.data.reason,
    });
    res.json({ failover });
  } catch (err) {
    next(err);
  }
});

router.post("/drills/run", requireWriteRole, (req, res, next) => {
  try {
    const parsed = drillSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: "VALIDATION_ERROR", details: parsed.error.issues });
    }
    const drill = runDisasterRecoveryDrill({
      tenantId: req.tenant.id,
      drillType: parsed.data.drillType,
    });
    res.status(201).json({ drill });
  } catch (err) {
    next(err);
  }
});

export default router;