from datetime import datetime, timezone
from typing import List, Optional
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(
    title="AgentSphere Inference & Vector Gateway",
    version="1.0.0",
    description="Tenant-scoped LLM inference routing, fallback, and embedding gateway.",
)


class InferenceRequest(BaseModel):
    model: str = Field(default="claude-3-7-sonnet")
    prompt: str = Field(..., min_length=3, max_length=4000)
    temperature: float = Field(default=0.2, ge=0.0, le=1.0)
    max_tokens: int = Field(default=1024, ge=64, le=32000)


class EmbeddingRequest(BaseModel):
    texts: List[str] = Field(..., min_length=1, max_length=32)


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "agentsphere-inference-gateway",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/v1/infer")
def run_inference(
    payload: InferenceRequest,
    x_tenant_id: Optional[str] = Header(default=None),
):
    if not x_tenant_id:
        raise HTTPException(
            status_code=401,
            detail="Header 'x-tenant-id' is required for inference routing.",
        )

    # Deterministic mock/provider-routed inference response with fallback metadata
    supported_models = {"claude-3-7-sonnet", "gpt-4o", "gemini-2.0-flash"}
    routed_model = (
        payload.model if payload.model in supported_models else "gemini-2.0-flash"
    )
    fallback_used = routed_model != payload.model

    tokens_used = min(payload.max_tokens, 320 + len(payload.prompt) * 2)

    return {
        "tenantId": x_tenant_id,
        "requestedModel": payload.model,
        "routedModel": routed_model,
        "fallbackUsed": fallback_used,
        "output": f"[{routed_model} | tenant={x_tenant_id}] Completed inference for: {payload.prompt[:160]}",
        "usage": {
            "promptTokens": Math_ceil(len(payload.prompt) / 4),
            "totalTokens": tokens_used,
        },
        "latencyMs": 145,
    }


def Math_ceil(val: float) -> int:
    return int(val) if val == int(val) else int(val) + 1


@app.post("/v1/embeddings")
def generate_embeddings(
    payload: EmbeddingRequest,
    x_tenant_id: Optional[str] = Header(default=None),
):
    if not x_tenant_id:
        raise HTTPException(
            status_code=401,
            detail="Header 'x-tenant-id' is required for vector embedding generation.",
        )

    vectors = []
    for idx, text in enumerate(payload.texts):
        seed = (sum(ord(ch) for ch in text) % 97) / 100.0
        vec = [round(seed if i == (idx % 16) else 0.01, 4) for i in range(1536)]
        vectors.append(vec)

    return {
        "tenantId": x_tenant_id,
        "dimensions": 1536,
        "count": len(vectors),
        "embeddings": vectors,
    }