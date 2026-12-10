/**
 * Unified Runtime-Agnostic Grounded LLM Provider Dispatcher (`src/providers/`).
 *
 * Shared cleanly by both the Stateless Cloudflare Worker (`src/worker/`) and the
 * Headless Node.js CLI (`src/cli/`) without cross-layer imports.
 */

import { CHANNELS, type FullChatDeepDive } from "../core/index.ts";
import { runGeminiCodebookProbe, runGeminiFullChatProbe } from "./gemini.ts";
import { runOpenAiCodebookProbe, runOpenAiFullChatProbe } from "./openai.ts";
import type { FullChatProbeInput, ProviderProbeInput, ProviderProbeOutput } from "./shared.ts";

export * from "./shared.ts";
export * from "./openai.ts";
export * from "./gemini.ts";

export async function executeChannelProbe(
  input: ProviderProbeInput
): Promise<ProviderProbeOutput> {
  const spec = CHANNELS[input.channelId];
  return spec.provider === "openai"
    ? runOpenAiCodebookProbe(input)
    : runGeminiCodebookProbe(input);
}

export async function executeFullChatProbe(
  input: FullChatProbeInput
): Promise<FullChatDeepDive> {
  const spec = CHANNELS[input.channelId];
  return spec.provider === "openai"
    ? runOpenAiFullChatProbe(input)
    : runGeminiFullChatProbe(input);
}
