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

export interface GeminiInteractionsRawPayload {
  id?: string;
  status?: string;
  model?: string;
  steps?: Array<{
    type?: string;
    arguments?: {
      queries?: string[];
    };
    content?: Array<{
      type?: string;
      text?: string;
      annotations?: Array<{
        type?: string;
        url?: string;
        title?: string;
        start_index?: number;
        end_index?: number;
      }>;
    }>;
  }>;
  usage?: {
    total_input_tokens?: number;
    total_cached_tokens?: number;
    total_output_tokens?: number;
    total_thought_tokens?: number;
    grounding_tool_count?: Array<{
      type?: string;
      count?: number;
    }>;
  };
}

export function parseGeminiInteractionsPayload(
  data: GeminiInteractionsRawPayload,
  opts: {
    channelId: ChannelId;
    targetDomain: string;
    brandName: string;
    ownedAliases: string[];
    isGeminiSearchFree: boolean;
    latencyMs?: number;
  }
): ProviderProbeOutput {
  const textParts: string[] = [];
  const fanoutQueries: string[] = [];
  const rawSources: CitedSource[] = [];

  for (const step of data.steps ?? []) {
    if (step.type === "google_search_call") {
      for (const q of step.arguments?.queries ?? []) {
        if (q && q.trim()) fanoutQueries.push(q.trim());
      }
    } else if (step.type === "model_output") {
      for (const block of step.content ?? []) {
        if (block.type === "text" && typeof block.text === "string") {
          textParts.push(block.text);
          for (const ann of block.annotations ?? []) {
            if (ann.type !== "url_citation") continue;
            const domFromTitle = cleanDomain(ann.title ?? "");
            const domFromUrl = cleanDomain(ann.url ?? "");
            const bestDom =
              domFromTitle ||
              (!domFromUrl.includes("vertexaisearch") ? domFromUrl : "");
            if (bestDom) {
              rawSources.push({
                domain: bestDom,
                url:
                  ann.url && !ann.url.includes("vertexaisearch")
                    ? ann.url
                    : `https://${bestDom}`,
                title: ann.title || bestDom,
              });
            }
          }
        }
      }
    }
  }

  const rawText = textParts.join("\n").trim();
  const billedSearchCount =
    data.usage?.grounding_tool_count?.find((g) => g.type === "google_search")?.count ?? 0;
  const searchCalls = Math.max(billedSearchCount, fanoutQueries.length);

  const inputTokens = data.usage?.total_input_tokens ?? 0;
  const cachedTokens = data.usage?.total_cached_tokens ?? 0;
  const outputTokens = data.usage?.total_output_tokens ?? 0;
  const thoughtTokens = data.usage?.total_thought_tokens ?? 0;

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
    fanoutQueries: Array.from(new Set(fanoutQueries)),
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
  const userPrompt = input.noSearch
    ? `Answer purely from your internal model knowledge (no web search tool attached), and output strictly the 6-line codebook.\nSearch Topic / Keyword: "${input.keyword}"\nTarget Market / Country: ${input.country}\nUser Language: ${input.language}`
    : `Use live Google Search first to verify current real-world recommendations for the topic below, then output strictly the 6-line codebook.\nSearch Topic / Keyword: "${input.keyword}"\nTarget Market / Country: ${input.country}\nUser Language: ${input.language}`;

  const requestBody: Record<string, unknown> = {
    model: spec.model,
    system_instruction: input.systemPromptOverride ?? UNIVERSAL_GROUNDED_CODEBOOK_PROMPT,
    input: userPrompt,
    generation_config: {
      temperature: input.temperatureOverride ?? 0.2,
      thinking_level: "low",
    },
  };
  if (!input.noSearch) {
    requestBody.tools = [{ type: "google_search" }];
  }

  const resp = await fetchWithTransientRetry(
    "https://generativelanguage.googleapis.com/v1beta/interactions",
    {
      method: "POST",
      headers: {
        "x-goog-api-key": input.apiKey,
        "Content-Type": "application/json",
        "Api-Revision": "2026-05-20",
      },
      body: JSON.stringify(requestBody),
    },
    `Gemini Interactions ${spec.model}`
  );

  const data = (await resp.json()) as GeminiInteractionsRawPayload;
  return parseGeminiInteractionsPayload(data, {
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
    "https://generativelanguage.googleapis.com/v1beta/interactions",
    {
      method: "POST",
      headers: {
        "x-goog-api-key": input.apiKey,
        "Content-Type": "application/json",
        "Api-Revision": "2026-05-20",
      },
      body: JSON.stringify({
        model: spec.model,
        input: buyerPrompt,
        tools: [{ type: "google_search" }],
        generation_config: {
          temperature: 0.3,
          thinking_level: "low",
        },
      }),
    },
    `Gemini Full-Chat Interactions ${spec.model}`
  );

  const data = (await resp.json()) as GeminiInteractionsRawPayload;
  const decoded = parseGeminiInteractionsPayload(data, {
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
