import { store } from "../store/memoryStore.js";

/**
 * Splits tenant document text into overlapping chunks for grounded RAG retrieval.
 */
export function chunkText(text, chunkSize = 180, overlap = 30) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];

  const chunks = [];
  let start = 0;
  while (start < clean.length) {
    const end = Math.min(clean.length, start + chunkSize);
    chunks.push(clean.slice(start, end));
    if (end === clean.length) break;
    start = Math.max(0, end - overlap);
  }
  return chunks;
}

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

/**
 * Computes lexical cosine similarity between query and chunk tokens.
 */
export function computeSimilarity(query, chunk) {
  const qTokens = tokenize(query);
  const cTokens = tokenize(chunk);
  if (qTokens.length === 0 || cTokens.length === 0) return 0;

  const qFreq = new Map();
  const cFreq = new Map();

  for (const t of qTokens) qFreq.set(t, (qFreq.get(t) || 0) + 1);
  for (const t of cTokens) cFreq.set(t, (cFreq.get(t) || 0) + 1);

  let dot = 0;
  for (const [term, count] of qFreq.entries()) {
    if (cFreq.has(term)) {
      dot += count * cFreq.get(term);
    }
  }

  const qMag = Math.sqrt([...qFreq.values()].reduce((s, v) => s + v * v, 0));
  const cMag = Math.sqrt([...cFreq.values()].reduce((s, v) => s + v * v, 0));

  if (qMag === 0 || cMag === 0) return 0;
  return Number((dot / (qMag * cMag)).toFixed(4));
}

/**
 * Retrieves top-K grounded citations strictly within the active tenant boundary.
 */
export function retrieveTenantCitations({ tenantId, query, topK = 3, minScore = 0.05 }) {
  if (!tenantId) {
    throw new Error("tenantId is required for grounded RAG retrieval.");
  }

  const tenantDocs = store.knowledgeDocs.filter((d) => d.tenantId === tenantId);
  const scoredChunks = [];

  for (const doc of tenantDocs) {
    const body = `${doc.fileName.replace(/[_.-]/g, " ")} ${doc.contentPreview || ""}`;
    const chunks = chunkText(body, 220, 40);

    chunks.forEach((chunk, idx) => {
      const score = computeSimilarity(query, chunk);
      if (score >= minScore) {
        scoredChunks.push({
          documentId: doc.id,
          fileName: doc.fileName,
          chunkIndex: idx,
          snippet: chunk,
          score,
        });
      }
    });
  }

  return scoredChunks.sort((a, b) => b.score - a.score).slice(0, topK);
}