-- Enable extensions for UUID generation and vector similarity search
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- 1. Tenants (Organizations / Workspaces)
CREATE TABLE IF NOT EXISTS tenants (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  plan VARCHAR(32) NOT NULL CHECK (plan IN ('Starter', 'Growth', 'Enterprise')),
  monthly_token_quota BIGINT NOT NULL DEFAULT 1000000 CHECK (monthly_token_quota > 0),
  used_tokens BIGINT NOT NULL DEFAULT 0 CHECK (used_tokens >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tenant Users & RBAC
CREATE TABLE IF NOT EXISTS tenant_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(64) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  email VARCHAR(160) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  role VARCHAR(24) NOT NULL CHECK (role IN ('owner', 'admin', 'operator', 'viewer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, email)
);

-- 3. AI Agents
CREATE TABLE IF NOT EXISTS agents (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(64) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL,
  role VARCHAR(200) NOT NULL,
  model VARCHAR(64) NOT NULL,
  temperature NUMERIC(3, 2) NOT NULL DEFAULT 0.20 CHECK (temperature >= 0 AND temperature <= 1),
  max_tokens INTEGER NOT NULL DEFAULT 2048 CHECK (max_tokens BETWEEN 256 AND 32000),
  system_prompt TEXT NOT NULL,
  prompt_version VARCHAR(24) NOT NULL DEFAULT 'v1.0.0',
  enabled_tools JSONB NOT NULL DEFAULT '[]'::jsonb,
  approval_required BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Agent Prompt Version History (Immutable Audit)
CREATE TABLE IF NOT EXISTS agent_prompt_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(64) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  agent_id VARCHAR(64) NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  version VARCHAR(24) NOT NULL,
  system_prompt TEXT NOT NULL,
  model VARCHAR(64) NOT NULL,
  created_by VARCHAR(120) NOT NULL DEFAULT 'system',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (agent_id, version)
);

-- 5. Workflows & Bounded Steps
CREATE TABLE IF NOT EXISTS workflows (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(64) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  agent_id VARCHAR(64) NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Knowledge Documents
CREATE TABLE IF NOT EXISTS knowledge_documents (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(64) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  file_name VARCHAR(255) NOT NULL,
  file_type VARCHAR(24) NOT NULL,
  size_kb INTEGER NOT NULL CHECK (size_kb > 0),
  chunks_count INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(24) NOT NULL DEFAULT 'Indexed',
  content_preview TEXT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Knowledge Vector Chunks (pgvector 1536-dim embeddings)
CREATE TABLE IF NOT EXISTS knowledge_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(64) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  document_id VARCHAR(64) NOT NULL REFERENCES knowledge_documents(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  chunk_text TEXT NOT NULL,
  embedding vector(1536),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (document_id, chunk_index)
);

-- 8. Execution Traces & Human Approval Audit Log
CREATE TABLE IF NOT EXISTS execution_traces (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(64) NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  agent_id VARCHAR(64) NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  input_prompt TEXT NOT NULL,
  status VARCHAR(32) NOT NULL CHECK (status IN ('Completed', 'Awaiting Approval', 'Blocked (Policy)', 'Failed')),
  tokens_used INTEGER NOT NULL DEFAULT 0,
  latency_ms INTEGER NOT NULL DEFAULT 0,
  output TEXT,
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  approved_by VARCHAR(120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Composite Indexes for Tenant-Scoped Queries & Vector Search
CREATE INDEX IF NOT EXISTS idx_agents_tenant ON agents(tenant_id);
CREATE INDEX IF NOT EXISTS idx_workflows_tenant ON workflows(tenant_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_docs_tenant ON knowledge_documents(tenant_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_tenant_doc ON knowledge_chunks(tenant_id, document_id);
CREATE INDEX IF NOT EXISTS idx_execution_traces_tenant_created ON execution_traces(tenant_id, created_at DESC);

-- HNSW Index for fast cosine similarity search on pgvector embeddings
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_embedding_hnsw
  ON knowledge_chunks USING hnsw (embedding vector_cosine_ops);

-- Row-Level Security (RLS) Policies for Defense-in-Depth Tenant Isolation
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE execution_traces ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_isolation_agents ON agents;
CREATE POLICY tenant_isolation_agents ON agents
  USING (tenant_id = current_setting('app.current_tenant_id', true));

DROP POLICY IF EXISTS tenant_isolation_workflows ON workflows;
CREATE POLICY tenant_isolation_workflows ON workflows
  USING (tenant_id = current_setting('app.current_tenant_id', true));

DROP POLICY IF EXISTS tenant_isolation_docs ON knowledge_documents;
CREATE POLICY tenant_isolation_docs ON knowledge_documents
  USING (tenant_id = current_setting('app.current_tenant_id', true));

DROP POLICY IF EXISTS tenant_isolation_chunks ON knowledge_chunks;
CREATE POLICY tenant_isolation_chunks ON knowledge_chunks
  USING (tenant_id = current_setting('app.current_tenant_id', true));

DROP POLICY IF EXISTS tenant_isolation_traces ON execution_traces;
CREATE POLICY tenant_isolation_traces ON execution_traces
  USING (tenant_id = current_setting('app.current_tenant_id', true));