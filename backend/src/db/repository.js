/**
 * SQL Query Builders & Vector Search Repository for AgentSphere (PostgreSQL + pgvector).
 * Enforces explicit tenant_id filtering alongside PostgreSQL Row-Level Security (RLS).
 */

export function buildVectorSimilarityQuery({ tenantId, embeddingVector, topK = 5 }) {
  if (!tenantId) {
    throw new Error("tenantId is mandatory for vector similarity search.");
  }
  if (!Array.isArray(embeddingVector) || embeddingVector.length !== 1536) {
    throw new Error("embeddingVector must be a 1536-dimensional float array.");
  }

  const vectorLiteral = `[${embeddingVector.join(",")}]`;

  return {
    text: `
      SELECT
        kc.id,
        kc.document_id,
        kd.file_name,
        kc.chunk_index,
        kc.chunk_text,
        1 - (kc.embedding <=> $2::vector) AS similarity_score
      FROM knowledge_chunks kc
      JOIN knowledge_documents kd ON kd.id = kc.document_id
      WHERE kc.tenant_id = $1
        AND kd.tenant_id = $1
      ORDER BY kc.embedding <=> $2::vector ASC
      LIMIT $3;
    `,
    values: [tenantId, vectorLiteral, topK],
  };
}

export async function fetchTenantAgentsFromDb(client, tenantId) {
  const res = await client.query(
    `SELECT id, tenant_id, name, role, model, temperature, max_tokens,
            system_prompt, prompt_version, enabled_tools, approval_required, updated_at
     FROM agents
     WHERE tenant_id = $1
     ORDER BY updated_at DESC`,
    [tenantId]
  );
  return res.rows;
}

export async function insertPromptVersionAudit(client, payload) {
  const { tenantId, agentId, version, systemPrompt, model, createdBy = "system" } = payload;
  const res = await client.query(
    `INSERT INTO agent_prompt_versions (tenant_id, agent_id, version, system_prompt, model, created_by)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (agent_id, version) DO NOTHING
     RETURNING id, version, created_at`,
    [tenantId, agentId, version, systemPrompt, model, createdBy]
  );
  return res.rows[0] || null;
}