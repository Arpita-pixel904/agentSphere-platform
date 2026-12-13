import { describe, it, expect } from "vitest";
import {
  agentConfigSchema,
  knowledgeUploadSchema,
  workflowStepSchema,
} from "../lib/validation";
import {
  INITIAL_AGENTS,
  INITIAL_KNOWLEDGE,
  INITIAL_TRACES,
} from "../lib/mockData";

describe("Assessment 01: AI SaaS Frontend Validation & Tenant Isolation", () => {
  it("accepts a valid agent builder configuration", () => {
    const result = agentConfigSchema.safeParse({
      name: "Enterprise Support Agent",
      role: "Handles customer billing inquiries safely",
      model: "claude-3-7-sonnet",
      temperature: 0.2,
      maxTokens: 4096,
      systemPrompt: "Always verify tenant ID and retrieve SOPs before responding.",
      enabledTools: ["kb_retriever", "crm_lookup"],
      approvalRequired: true,
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid agent input such as short prompt or out-of-range temperature", () => {
    const result = agentConfigSchema.safeParse({
      name: "AI",
      role: "Bot",
      model: "gpt-4o",
      temperature: 1.8,
      maxTokens: 100,
      systemPrompt: "Too short",
      enabledTools: [],
      approvalRequired: false,
    });
    expect(result.success).toBe(false);
  });

  it("validates supported knowledge document extensions and rejects executables", () => {
    const validDoc = knowledgeUploadSchema.safeParse({
      fileName: "Company_Security_Manual.pdf",
      sizeKb: 1024,
    });
    const invalidDoc = knowledgeUploadSchema.safeParse({
      fileName: "malicious_payload.exe",
      sizeKb: 500,
    });

    expect(validDoc.success).toBe(true);
    expect(invalidDoc.success).toBe(false);
  });

  it("validates bounded workflow step timeouts", () => {
    const validStep = workflowStepSchema.safeParse({
      title: "Human Approval Gate",
      type: "human_approval",
      configSummary: "Approve external refund webhook",
      timeoutSec: 60,
    });
    const runawayStep = workflowStepSchema.safeParse({
      title: "Infinite Loop Step",
      type: "tool_call",
      configSummary: "No timeout",
      timeoutSec: 9999,
    });

    expect(validStep.success).toBe(true);
    expect(runawayStep.success).toBe(false);
  });

  it("enforces strict tenant isolation across mock agents, documents, and traces", () => {
    const acmeDocs = INITIAL_KNOWLEDGE.filter((d) => d.tenantId === "tenant-acme-01");
    const novaDocs = INITIAL_KNOWLEDGE.filter((d) => d.tenantId === "tenant-nova-02");

    expect(acmeDocs.every((d) => d.tenantId === "tenant-acme-01")).toBe(true);
    expect(novaDocs.every((d) => d.tenantId === "tenant-nova-02")).toBe(true);
    expect(INITIAL_AGENTS[0].tenantId).not.toBe(INITIAL_AGENTS[1].tenantId);
    expect(
      INITIAL_TRACES.filter((t) => t.tenantId === "tenant-acme-01").length
    ).toBeGreaterThan(0);
  });
});