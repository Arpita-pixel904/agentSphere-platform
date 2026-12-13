import { Router } from "express";
import { store } from "../store/memoryStore.js";
import { requireTenantContext, requireWriteRole } from "../middleware/tenantAuth.js";
import { ingestKnowledgeSchema } from "../validators/schemas.js";

const router = Router();

router.use(requireTenantContext);

router.get("/", (req, res) => {
  const documents = store.knowledgeDocs.filter((d) => d.tenantId === req.tenant.id);
  res.json({ documents });
});

router.post("/", requireWriteRole, (req, res) => {
  const parsed = ingestKnowledgeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "VALIDATION_ERROR",
      details: parsed.error.issues,
    });
  }

  const ext = parsed.data.fileName.split(".").pop().toUpperCase();
  const doc = {
    id: `doc-${Date.now()}`,
    tenantId: req.tenant.id,
    fileName: parsed.data.fileName,
    fileType: ext === "MD" ? "Markdown" : ext,
    sizeKb: parsed.data.sizeKb,
    chunksCount: Math.max(4, Math.ceil(parsed.data.sizeKb / 28)),
    status: "Indexed",
    contentPreview:
      parsed.data.contentPreview || `Indexed tenant knowledge chunks from ${parsed.data.fileName}`,
    uploadedAt: new Date().toISOString(),
  };

  store.knowledgeDocs.unshift(doc);
  res.status(201).json({ document: doc });
});

export default router;