/**
 * Google Gemini `:generateContent` Grounded Google Search Client & Metadata Decoder.
 *
 * - Sends `UNIVERSAL_GROUNDED_CODEBOOK_PROMPT` via `systemInstruction` for implicit prefix caching.
 * - Harvests visited URLs and search queries from `groundingMetadata.groundingChunks` at 0 output tokens.
 */

import {
  buildNaturalBuyerPrompt,
  CHANNELS,
  cleanDomain,
  computeActualCallCostUsd,
  parseUniversalCodebookResponse,
  UNIVERSAL_GROUNDED_CODEBOOK_PROMPT,
  type BuyerAngleId,
  type ChannelId,
  type CitedSource,
  type FullChatDeepDive,
  type IntentType,
} from "../core/index.ts";
import {
  deduplicateSources,
  fetchWithTransientRetry,
  type FullChatProbeInput,
  type ProviderProbeInput,
  type ProviderProbeOutput,
} from "./shared.ts";

export interface GeminiGenerateContentRawPayload {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string; thought?: boolean }> };
    groundingMetadata?: {
      webSearchQueries?: string[];
      groundingChunks?: Array<{
        web?: { uri?: string; title?: string; domain?: string };
      }>;
    };
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    cachedContentTokenCount?: number;
    candidatesTokenCount?: number;
    thoughtsTokenCount?: number;
  };
}

export function parseGeminiGenerateContentPayload(
  data: GeminiGenerateContentRawPayload,
  opts: {
    channelId: ChannelId;
    targetDomain: string;
    brandName: string;
    ownedAliases: string[];
    isGeminiSearchFree: boolean;
    latencyMs?: number;
  }
): ProviderProbeOutput {
  const candidate = data.candidates?.[0];
  const rawText = (candidate?.content?.parts ?? [])
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text)
    .join("\n")
    .trim();

  const grounding = candidate?.groundingMetadata;
  const fanoutQueries = (grounding?.webSearchQueries ?? []).filter(Boolean);
  const rawSources: CitedSource[] = [];

  for (const chunk of grounding?.groundingChunks ?? []) {
    const web = chunk.web;
    if (!web) continue;
    const domFromTitle = cleanDomain(web.title ?? "");
    const domFromDomain = cleanDomain(web.domain ?? "");
    const domFromUri = cleanDomain(web.uri ?? "");
    const bestDom =
      domFromDomain ||
      domFromTitle ||
      (!domFromUri.includes("vertexaisearch") ? domFromUri : "");

    if (bestDom) {
      rawSources.push({
        domain: bestDom,
        url: web.uri && !web.uri.includes("vertexaisearch") ? web.uri : `https://${bestDom}`,
        title: web.title || bestDom,
      });
    }
  }

  const searchCalls =
    fanoutQueries.length > 0 || rawSources.length > 0 ? Math.max(1, fanoutQueries.length) : 0;
  const inputTokens = data.usageMetadata?.promptTokenCount ?? 0;
  const cachedTokens = data.usageMetadata?.cachedContentTokenCount ?? 0;
  const outputTokens = data.usageMetadata?.candidatesTokenCount ?? 0;
  const thoughtTokens = data.usageMetadata?.thoughtsTokenCount ?? 0;

  const parsed = parseUniversalCodebookResponse(
    rawText,
    opts.targetDomain,
    opts.brandName,
    opts.ownedAliases
  );

  const costUsd = computeActualCallCostUsd(
    opts.channelId,
    inputTokens,
    cachedTokens,
    outputTokens,
    thoughtTokens,
    searchCalls,
    opts.isGeminiSearchFree
  );

  return {
    parsed,
    rawText,
    fanoutQueries,
    citedSources: deduplicateSources(rawSources),
    inputTokens,
    cachedTokens,
    outputTokens,
    thoughtTokens,
    searchCalls,
    costUsd,
    latencyMs: opts.latencyMs ?? 0,
  };
}

export async function runGeminiCodebookProbe(
  input: ProviderProbeInput
): Promise<ProviderProbeOutput> {
  const spec = CHANNELS[input.channelId];
  const t0 = Date.now();
  const userPrompt = `Search Topic / Keyword: "${input.keyword}"\nTarget Market / Country: ${input.country}\nUser Language: ${input.language}`;

  const resp = await fetchWithTransientRetry(
    `https://generativelanguage.googleapis.com/v1beta/models/${spec.model}:generateContent`,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": input.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: UNIVERSAL_GROUNDED_CODEBOOK_PROMPT }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: userPrompt }],
          },
        ],
        tools: [{ google_search: {} }],
        generationConfig: {
          temperature: 0.2,
          thinkingConfig: { thinkingLevel: "LOW" },
        },
      }),
    },
    `Gemini ${spec.model}`
  );

  const data = (await resp.json()) as GeminiGenerateContentRawPayload;
  return parseGeminiGenerateContentPayload(data, {
    channelId: input.channelId,
    targetDomain: input.targetDomain,
    brandName: input.brandName,
    ownedAliases: input.ownedAliases,
    isGeminiSearchFree: input.isGeminiSearchFree,
    latencyMs: Date.now() - t0,
  });
}

export async function runGeminiFullChatProbe(
  input: FullChatProbeInput
): Promise<FullChatDeepDive> {
  const spec = CHANNELS[input.channelId];
  const angle: BuyerAngleId = input.angle ?? "A1";
  const intent: IntentType = input.intent ?? "SOFTWARE_DIGITAL";
  const buyerPrompt = buildNaturalBuyerPrompt(
    input.keyword,
    intent,
    angle,
    input.country,
    input.language
  );
  const t0 = Date.now();

  const resp = await fetchWithTransientRetry(
    `https://generativelanguage.googleapis.com/v1beta/models/${spec.model}:generateContent`,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": input.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: buyerPrompt }],
          },
        ],
        tools: [{ google_search: {} }],
        generationConfig: {
          temperature: 0.3,
          thinkingConfig: { thinkingLevel: "LOW" },
        },
      }),
    },
    `Gemini Full-Chat ${spec.model}`
  );

  const data = (await resp.json()) as GeminiGenerateContentRawPayload;
  const decoded = parseGeminiGenerateContentPayload(data, {
    channelId: input.channelId,
    targetDomain: "",
    brandName: "",
    ownedAliases: [],
    isGeminiSearchFree: input.isGeminiSearchFree,
    latencyMs: Date.now() - t0,
  });

  return {
    angle,
    buyerPrompt,
    responseText: decoded.rawText,
    fanoutQueries: decoded.fanoutQueries,
    citedSources: decoded.citedSources,
    inputTokens: decoded.inputTokens,
    outputTokens: decoded.outputTokens,
    thoughtTokens: decoded.thoughtTokens,
    searchCalls: decoded.searchCalls,
    costUsd: decoded.costUsd,
    latencyMs: decoded.latencyMs,
    capturedAt: new Date().toISOString(),
  };
}
