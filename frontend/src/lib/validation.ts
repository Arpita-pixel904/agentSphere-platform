import { z } from "zod";

export const agentConfigSchema = z.object({
  name: z.string().min(3, "Agent name must be at least 3 characters").max(60),
  role: z.string().min(3, "Role description is required").max(100),
  model: z.enum(["gpt-4o", "claude-3-7-sonnet", "gemini-2.0-flash"]),
  temperature: z.number().min(0).max(1),
  maxTokens: z.number().int().min(256).max(32000),
  systemPrompt: z
    .string()
    .min(15, "System prompt must be at least 15 characters")
    .max(4000, "System prompt cannot exceed 4000 characters"),
  enabledTools: z.array(z.string()).max(10),
  approvalRequired: z.boolean(),
});

export const knowledgeUploadSchema = z.object({
  fileName: z
    .string()
    .min(3, "File name is required")
    .regex(/\.(pdf|md|csv|txt)$/i, "Only PDF, MD, CSV, or TXT files are allowed"),
  sizeKb: z.number().positive().max(25600, "Max file size is 25MB"),
});

export const workflowStepSchema = z.object({
  title: z.string().min(3, "Step title must be at least 3 characters"),
  type: z.enum(["prompt", "retrieval", "tool_call", "human_approval"]),
  configSummary: z.string().min(5, "Configuration summary required"),
  timeoutSec: z.number().int().min(5).max(300),
});