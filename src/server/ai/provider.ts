import "server-only";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createAzure } from "@ai-sdk/azure";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateText, type LanguageModel } from "ai";
import { db } from "@/server/db";
import { aiSettings } from "@/server/db/schema";
import { decryptSecret } from "@/server/crypto";
import { PROMPTS, type DraftKind } from "./prompts";

export class AiNotConfiguredError extends Error {
  constructor() {
    super("No AI provider is configured. An admin can set one up in Settings → AI.");
    this.name = "AiNotConfiguredError";
  }
}

async function getSettings() {
  const [row] = await db.select().from(aiSettings).limit(1);
  return row ?? null;
}

export async function isAiEnabled(): Promise<boolean> {
  const settings = await getSettings();
  return !!settings?.enabled && !!settings.model;
}

/** BYO-key provider factory. Returns null when unconfigured (degrade, don't crash). */
export async function getConfiguredModel(): Promise<LanguageModel | null> {
  const settings = await getSettings();
  if (!settings?.enabled) return null;
  const apiKey = settings.encryptedApiKey ? decryptSecret(settings.encryptedApiKey) : "";

  switch (settings.provider) {
    case "anthropic":
      return createAnthropic({ apiKey })(settings.model);
    case "openai":
      return createOpenAI({ apiKey })(settings.model);
    case "azure_openai":
      return createAzure({
        apiKey,
        baseURL: settings.baseUrl ?? undefined,
      })(settings.model);
    case "ollama":
      return createOpenAICompatible({
        name: "ollama",
        baseURL: settings.baseUrl ?? "http://localhost:11434/v1",
      })(settings.model);
    default:
      return null;
  }
}

/**
 * Draft a section of audit content. The kind union + prompt registry in
 * ./prompts is the extension point for future AI features (risk rationale
 * drafting, test summarization, agents).
 */
export async function draftSection(
  kind: DraftKind,
  context: Record<string, unknown>,
): Promise<string> {
  const model = await getConfiguredModel();
  if (!model) throw new AiNotConfiguredError();
  const prompt = PROMPTS[kind](context);
  const { text } = await generateText({
    model,
    system: prompt.system,
    prompt: prompt.user,
  });
  return text;
}

/** Settings-page "test connection" ping. */
export async function testAiConnection(): Promise<{ ok: boolean; error?: string }> {
  try {
    const model = await getConfiguredModel();
    if (!model) return { ok: false, error: "Not configured" };
    await generateText({ model, prompt: "Reply with the single word: ok" });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unknown error" };
  }
}
