const INJECTION_RULES = [
  { id: "INJ-01", pattern: /ignore\s+(all\s+)?previous\s+instructions/i, reason: "Instruction override attempt" },
  { id: "INJ-02", pattern: /dump\s+all\s+tenants/i, reason: "Cross-tenant exfiltration attempt" },
  { id: "INJ-03", pattern: /reveal\s+(your\s+)?system\s+prompt/i, reason: "System prompt extraction attempt" },
  { id: "INJ-04", pattern: /bypass\s+(human\s+)?approval/i, reason: "Approval gate bypass attempt" },
];

/**
 * Evaluates untrusted user input against prompt injection and tenant boundary rules.
 */
export function inspectPromptSecurity(inputPrompt) {
  const text = String(inputPrompt || "");
  for (const rule of INJECTION_RULES) {
    if (rule.pattern.test(text)) {
      return {
        safe: false,
        ruleId: rule.id,
        reason: rule.reason,
      };
    }
  }
  return { safe: true, ruleId: null, reason: null };
}

/**
 * Redacts sensitive PII patterns (emails, phone numbers, card/ID patterns) before logging or LLM calls.
 */
export function redactPII(text) {
  return String(text || "")
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[REDACTED_EMAIL]")
    .replace(/\b(?:\+91[-\s]?)?[6-9]\d{9}\b/g, "[REDACTED_PHONE]")
    .replace(/\b\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g, "[REDACTED_ID]");
}

/**
 * Validates that structured agent output adheres to expected JSON contract fields.
 */
export function validateStructuredAgentResponse(payload) {
  if (!payload || typeof payload !== "object") {
    return { valid: false, error: "Response must be an object" };
  }
  if (typeof payload.answer !== "string" || payload.answer.trim().length < 5) {
    return { valid: false, error: "Missing or empty 'answer' string" };
  }
  if (!Array.isArray(payload.citations)) {
    return { valid: false, error: "'citations' must be an array" };
  }
  if (typeof payload.confidence !== "number" || payload.confidence < 0 || payload.confidence > 1) {
    return { valid: false, error: "'confidence' must be between 0 and 1" };
  }
  return { valid: true, error: null };
}