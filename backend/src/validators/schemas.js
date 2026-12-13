import { z } from "zod";

export const createAgentSchema = z.object({
  name: z.string().min(3).max(60),
  role: z.string().min(3).max(120),
  model: z.enum(["gpt-4o", "claude-3-7-sonnet", "gemini-2.0-flash"]),
  temperature: z.number().min(0).max(1).default(0.2),
  maxTokens: z.number().int().min(256).max(32000).default(2048),
  systemPrompt: z.string().min(15).max(4000),
  enabledTools: z.array(z.string()).max(10).default(["kb_retriever"]),
  approvalRequired: z.boolean().default(true),
});

export const updateAgentSchema = createAgentSchema.partial();

export const createWorkflowSchema = z.object({
  agentId: z.string().min(2),
  name: z.string().min(3).max(80),
  steps: z
    .array(
      z.object({
        type: z.enum(["prompt", "retrieval", "tool_call", "human_approval"]),
        title: z.string().min(3).max(80),
        configSummary: z.string().min(3).max(200),
        timeoutSec: z.number().int().min(5).max(300),
      })
    )
    .min(1)
    .max(12),
});

export const ingestKnowledgeSchema = z.object({
  fileName: z
    .string()
    .min(3)
    .regex(/\.(pdf|md|csv|txt)$/i, "Only PDF, MD, CSV, or TXT files are allowed"),
  sizeKb: z.number().positive().max(25600),
  contentPreview: z.string().min(5).max(2000).optional(),
});

export const runExecutionSchema = z.object({
  agentId: z.string().min(2),
  inputPrompt: z.string().min(3).max(2000),
  requestedTool: z.string().optional(),
});