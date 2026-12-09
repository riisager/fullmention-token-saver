/**
 * Stateless Grounded ID-Codebook Engine (Open-Source Proof of Concept).
 *
 * How FullMention cuts grounded AI Share of Voice token spend by ~95%:
 * 1. 4-in-1 Integer ID-Codebook Compression: Evaluates 4 realistic buyer prompts (A1..A4)
 *    on top of ONE live web search call in ~150 output tokens instead of 4 x ~850 verbose tokens.
 * 2. >=1,024-Token Static Prefix Caching: Triggers automatic 90–95% input prompt caching on
 *    OpenAI /v1/responses (`prompt_cache_key`) and Gemini 4 (`cachedContentTokenCount`).
 * 3. Zero-Output-Token Citation Extraction: Pulls fan-out search queries and cited source URLs
 *    directly from native provider grounding metadata (`web_search_call` / `groundingMetadata`).
 */

import type { CitedSource } from "../shared/aggregator.ts";
import { CHANNELS, computeActualCallCostUsd, type ChannelId } from "../shared/channels.ts";
import {
  cleanDomain,
  parseUniversalCodebookResponse,
  type ParsedCodebookOutput,
} from "../shared/parser.ts";
import { UNIVERSAL_GROUNDED_CODEBOOK_PROMPT } from "../shared/prompt.ts";

export { UNIVERSAL_GROUNDED_CODEBOOK_PROMPT };

export interface EngineRunInput {
  keyword: string;
  country: string;
  language: string;
  channelId: ChannelId;
  apiKey: string;
  targetDomain: string;
  brandName: string;
  ownedAliases: string[];
  isGeminiSearchFree: boolean;
}

export interface EngineRunOutput {
  parsed: ParsedCodebookOutput;
  rawText: string;
  fanoutQueries: string[];
  citedSources: CitedSource[];
  inputTokens: number;
  cachedTokens: number;
  outputTokens: number;
  thoughtTokens: number;
  searchCalls: number;
  costUsd: number;
  latencyMs: number;
}

function deduplicateSources(sources: CitedSource[]): CitedSource[] {
  const seen = new Set<string>();
  const out: CitedSource[] = [];
  for (const s of sources) {
    const dom = cleanDomain(s.domain || s.url);
    if (!dom || dom.includes("vertexaisearch.cloud.google.com")) continue;
    const key = s.url || dom;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      domain: dom,
      url: s.url,
      title: (s.title || dom).slice(0, 140),
    });
    if (out.length >= 20) break;
  }
  return out;
}

export interface OpenAiResponsesRawPayload {
  id?: string;
  status?: string;
  error?: { message?: string; code?: string } | null;
  output?: Array<{
    type?: string;
    action?: {
      query?: string;
      queries?: string[];
      sources?: Array<{ url?: string; title?: string }>;
    };
    content?: Array<{
      type?: string;
      text?: string;
      annotations?: Array<{ url?: string; title?: string }>;
    }>;
  }>;
  usage?: {
    input_tokens?: number;
    input_tokens_details?: { cached_tokens?: number };
    output_tokens?: number;
    output_tokens_details?: { reasoning_tokens?: number };
  };
}

export function parseOpenAiResponsePayload(
  data: OpenAiResponsesRawPayload,
  opts: {
    channelId: ChannelId;
    targetDomain: string;
    brandName: string;
    ownedAliases: string[];
    latencyMs?: number;
  }
): EngineRunOutput {
  let rawText = "";
  let searchCalls = 0;
  const fanoutQueries: string[] = [];
  const rawSources: CitedSource[] = [];

  for (const item of data.output ?? []) {
    if (item.type === "web_search_call") {
      searchCalls += 1;
      if (item.action?.query) fanoutQueries.push(item.action.query);
      for (const q of item.action?.queries ?? []) {
        if (q && !fanoutQueries.includes(q)) fanoutQueries.push(q);
      }
      for (const src of item.action?.sources ?? []) {
        if (src.url) {
          rawSources.push({
            domain: cleanDomain(src.url),
            url: src.url,
            title: src.title ?? cleanDomain(src.url),
          });
        }
      }
    }
    for (const c of item.content ?? []) {
      if (c.type === "output_text" || c.type === "text") {
        rawText += c.text ?? "";
      }
      for (const ann of c.annotations ?? []) {
        if (ann.url) {
          rawSources.push({
            domain: cleanDomain(ann.url),
            url: ann.url,
            title: ann.title ?? cleanDomain(ann.url),
          });
        }
      }
    }
  }

  const inputTokens = data.usage?.input_tokens ?? 0;
  const cachedTokens = data.usage?.input_tokens_details?.cached_tokens ?? 0;
  const outputTokens = data.usage?.output_tokens ?? 0;
  const thoughtTokens = data.usage?.output_tokens_details?.reasoning_tokens ?? 0;

  const parsed = parseUniversalCodebookResponse(
    rawText.trim(),
    opts.targetDomain,
    opts.brandName,
    opts.ownedAliases
  );

  const costUsd = computeActualCallCostUsd(
    opts.channelId,
    inputTokens,
    cachedTokens,
    Math.max(0, outputTokens - thoughtTokens),
    thoughtTokens,
    searchCalls,
    false
  );

  return {
    parsed,
    rawText: rawText.trim(),
    fanoutQueries,
    citedSources: deduplicateSources(rawSources),
    inputTokens,
    cachedTokens,
    outputTokens: Math.max(0, outputTokens - thoughtTokens),
    thoughtTokens,
    searchCalls,
    costUsd,
    latencyMs: opts.latencyMs ?? 0,
  };
}

async function fetchWithTransientRetry(
  url: string,
  init: RequestInit,
  label: string,
  maxAttempts = 3
): Promise<Response> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const resp = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(90000),
    });
    if (resp.ok) return resp;
    if ((resp.status === 429 || resp.status >= 500) && attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, 1500 * attempt));
      continue;
    }
    const errText = await resp.text();
    throw new Error(`${label} HTTP ${resp.status}: ${errText.slice(0, 240)}`);
  }
  throw new Error(`${label} failed after ${maxAttempts} attempts`);
}

async function runOpenAiChannel(input: EngineRunInput): Promise<EngineRunOutput> {
  const spec = CHANNELS[input.channelId];
  const t0 = Date.now();

  const userPrompt = `Search Topic / Keyword: "${input.keyword}"\nTarget Market / Country: ${input.country}\nUser Language: ${input.language}`;

  const resp = await fetchWithTransientRetry(
    "https://api.openai.com/v1/responses",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${input.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: spec.model,
        prompt_cache_key: `fm_oss_v6_${spec.model}`,
        max_tool_calls: 1,
        tools: [{ type: "web_search_preview", search_context_size: "low" }],
        include: ["web_search_call.action.sources"],
        input: [
          { role: "developer", content: UNIVERSAL_GROUNDED_CODEBOOK_PROMPT },
          { role: "user", content: userPrompt },
        ],
      }),
    },
    `OpenAI ${spec.model}`
  );

  const data = (await resp.json()) as OpenAiResponsesRawPayload;
  return parseOpenAiResponsePayload(data, {
    channelId: input.channelId,
    targetDomain: input.targetDomain,
    brandName: input.brandName,
    ownedAliases: input.ownedAliases,
    latencyMs: Date.now() - t0,
  });
}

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
): EngineRunOutput {
  const cand = data.candidates?.[0];
  const rawText = (cand?.content?.parts ?? [])
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text)
    .join("\n")
    .trim();

  const gm = cand?.groundingMetadata;
  const fanoutQueries = (gm?.webSearchQueries ?? []).filter(Boolean);
  const rawSources: CitedSource[] = [];

  for (const chunk of gm?.groundingChunks ?? []) {
    const w = chunk.web;
    if (!w) continue;
    const domFromTitle = cleanDomain(w.title ?? "");
    const domFromDomain = cleanDomain(w.domain ?? "");
    const domFromUri = cleanDomain(w.uri ?? "");
    const bestDom =
      domFromDomain ||
      domFromTitle ||
      (!domFromUri.includes("vertexaisearch") ? domFromUri : "");
    if (bestDom) {
      rawSources.push({
        domain: bestDom,
        url: w.uri && !w.uri.includes("vertexaisearch") ? w.uri : `https://${bestDom}`,
        title: w.title || bestDom,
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

async function runGeminiChannel(input: EngineRunInput): Promise<EngineRunOutput> {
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

export async function executeChannelProbe(input: EngineRunInput): Promise<EngineRunOutput> {
  const spec = CHANNELS[input.channelId];
  if (spec.provider === "openai") {
    return runOpenAiChannel(input);
  }
  return runGeminiChannel(input);
}
