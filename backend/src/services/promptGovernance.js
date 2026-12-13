import crypto from "node:crypto";
import { store } from "../store/memoryStore.js";

function ensurePromptRegistry() {
  if (!store.promptVersions) {
    store.promptVersions = store.agents.map((agent) => ({
      id: `pv-init-${agent.id}`,
      tenantId: agent.tenantId,
      agentId: agent.id,
      version: agent.promptVersion,
      model: agent.model,
      temperature: agent.temperature,
      systemPrompt: agent.systemPrompt,
      contentHash: computePromptHash(agent.systemPrompt, agent.model),
      authorRole: "admin",
      changeReason: "Initial baseline prompt release",
      createdAt: agent.updatedAt || new Date().toISOString(),
    }));
  }
  return store.promptVersions;
}

export function computePromptHash(systemPrompt, model) {
  return crypto
    .createHash("sha256")
    .update(`${model}::${String(systemPrompt || "").trim()}`)
    .digest("hex")
    .slice(0, 16);
}

export function listPromptVersions({ tenantId, agentId }) {
  const registry = ensurePromptRegistry();
  return registry.filter(
    (entry) => entry.tenantId === tenantId && entry.agentId === agentId
  );
}

export function recordPromptRevision({
  tenantId,
  agent,
  newSystemPrompt,
  newModel,
  newTemperature,
  authorRole = "admin",
  changeReason = "Prompt configuration updated",
}) {
  const registry = ensurePromptRegistry();

  const parts = agent.promptVersion.replace(/^v/, "").split(".").map(Number);
  const nextVersion = `v${parts[0] || 1}.${parts[1] || 0}.${(parts[2] || 0) + 1}`;

  const updatedPrompt = newSystemPrompt ?? agent.systemPrompt;
  const updatedModel = newModel ?? agent.model;
  const updatedTemp = newTemperature ?? agent.temperature;

  agent.systemPrompt = updatedPrompt;
  agent.model = updatedModel;
  agent.temperature = updatedTemp;
  agent.promptVersion = nextVersion;
  agent.updatedAt = new Date().toISOString();

  const revision = {
    id: `pv-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    tenantId,
    agentId: agent.id,
    version: nextVersion,
    model: updatedModel,
    temperature: updatedTemp,
    systemPrompt: updatedPrompt,
    contentHash: computePromptHash(updatedPrompt, updatedModel),
    authorRole,
    changeReason,
    createdAt: agent.updatedAt,
  };

  registry.unshift(revision);
  return revision;
}

export function diffPromptVersions({ tenantId, agentId, fromVersion, toVersion }) {
  const versions = listPromptVersions({ tenantId, agentId });
  const source = versions.find((v) => v.version === fromVersion);
  const target = versions.find((v) => v.version === toVersion);

  if (!source || !target) {
    const err = new Error("One or both requested prompt versions were not found for this agent.");
    err.statusCode = 404;
    err.code = "PROMPT_VERSION_NOT_FOUND";
    throw err;
  }

  return {
    agentId,
    fromVersion: source.version,
    toVersion: target.version,
    modelChanged: source.model !== target.model,
    temperatureChanged: source.temperature !== target.temperature,
    promptChanged: source.systemPrompt !== target.systemPrompt,
    fromHash: source.contentHash,
    toHash: target.contentHash,
    before: {
      model: source.model,
      temperature: source.temperature,
      systemPrompt: source.systemPrompt,
    },
    after: {
      model: target.model,
      temperature: target.temperature,
      systemPrompt: target.systemPrompt,
    },
  };
}

export function rollbackAgentPrompt({
  tenantId,
  agent,
  targetVersion,
  authorRole = "admin",
}) {
  const versions = listPromptVersions({ tenantId, agentId: agent.id });
  const target = versions.find((v) => v.version === targetVersion);

  if (!target) {
    const err = new Error(`Target rollback version '${targetVersion}' does not exist.`);
    err.statusCode = 404;
    err.code = "PROMPT_VERSION_NOT_FOUND";
    throw err;
  }

  return recordPromptRevision({
    tenantId,
    agent,
    newSystemPrompt: target.systemPrompt,
    newModel: target.model,
    newTemperature: target.temperature,
    authorRole,
    changeReason: `Rollback to verified release ${target.version} (hash=${target.contentHash})`,
  });
}