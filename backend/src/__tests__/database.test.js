import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildVectorSimilarityQuery } from "../db/repository.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationPath = path.resolve(__dirname, "../../db/migrations/001_init_agentsphere_pgvector.sql");
const seedPath = path.resolve(__dirname, "../../db/seeds/001_seed_tenants_and_agents.sql");

describe("Assessment 03: PostgreSQL + pgvector Schema, RLS & Repository Tests", () => {
  it("contains valid migration DDL with pgvector extension, HNSW index, and RLS policies", () => {
    const sql = fs.readFileSync(migrationPath, "utf8");

    expect(sql).toContain('CREATE EXTENSION IF NOT EXISTS "vector"');
    expect(sql).toContain("embedding vector(1536)");
    expect(sql).toContain("USING hnsw (embedding vector_cosine_ops)");
    expect(sql).toContain("ENABLE ROW LEVEL SECURITY");
    expect(sql).toContain("CREATE POLICY tenant_isolation_agents ON agents");
    expect(sql).toContain("CREATE POLICY tenant_isolation_chunks ON knowledge_chunks");
  });

  it("contains idempotent seed script for multi-tenant workspaces and prompt versions", () => {
    const seedSql = fs.readFileSync(seedPath, "utf8");

    expect(seedSql).toContain("INSERT INTO tenants");
    expect(seedSql).toContain("'tenant-acme-01'");
    expect(seedSql).toContain("'tenant-nova-02'");
    expect(seedSql).toContain("ON CONFLICT (id) DO UPDATE");
    expect(seedSql).toContain("INSERT INTO agent_prompt_versions");
  });

  it("builds tenant-scoped pgvector cosine similarity queries and rejects missing tenantId", () => {
    const dummyEmbedding = Array.from({ length: 1536 }, (_, i) => (i === 0 ? 0.99 : 0.01));

    expect(() =>
      buildVectorSimilarityQuery({ tenantId: "", embeddingVector: dummyEmbedding })
    ).toThrow("tenantId is mandatory");

    expect(() =>
      buildVectorSimilarityQuery({ tenantId: "tenant-acme-01", embeddingVector: [0.1, 0.2] })
    ).toThrow("1536-dimensional");

    const query = buildVectorSimilarityQuery({
      tenantId: "tenant-acme-01",
      embeddingVector: dummyEmbedding,
      topK: 4,
    });

    expect(query.text).toContain("WHERE kc.tenant_id = $1");
    expect(query.text).toContain("ORDER BY kc.embedding <=> $2::vector ASC");
    expect(query.values[0]).toBe("tenant-acme-01");
    expect(query.values[2]).toBe(4);
  });
});