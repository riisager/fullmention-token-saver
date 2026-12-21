/**
 * OpenAI `/v1/responses` Grounded Web Search Client & Metadata Decoder.
 *
 * - Triggers 90-95% prefix caching via static >1,400-token `UNIVERSAL_GROUNDED_CODEBOOK_PROMPT`
 *   and deterministic `prompt_cache_key`.
 * - Harvests visited URLs and fan-out search queries from `web_search_call.action.sources`
 *   and `annotations` at 0 output tokens.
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
): ProviderProbeOutput {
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

    for (const part of item.content ?? []) {
      if (part.type === "output_text" || part.type === "text") {
        rawText += part.text ?? "";
      }
      for (const ann of part.annotations ?? []) {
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
  const totalOutTokens = data.usage?.output_tokens ?? 0;
  const thoughtTokens = data.usage?.output_tokens_details?.reasoning_tokens ?? 0;
  const textOutputTokens = Math.max(0, totalOutTokens - thoughtTokens);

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
    textOutputTokens,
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
    outputTokens: textOutputTokens,
    thoughtTokens,
    searchCalls,
    costUsd,
    latencyMs: opts.latencyMs ?? 0,
  };
}

export async function runOpenAiCodebookProbe(
  input: ProviderProbeInput
): Promise<ProviderProbeOutput> {
  const spec = CHANNELS[input.channelId];
  const t0 = Date.now();
  const userPrompt = `Search Topic / Keyword: "${input.keyword}"\nTarget Market / Country: ${input.country}\nUser Language: ${input.language}`;

  const requestBody: Record<string, unknown> = {
    model: spec.model,
    prompt_cache_key: `fm_oss_${input.cacheKeyVersion ?? "v7.1"}${input.noSearch ? "_parametric" : ""}_${spec.model}`,
    input: [
      {
        role: "developer",
        content: input.systemPromptOverride ?? UNIVERSAL_GROUNDED_CODEBOOK_PROMPT,
      },
      { role: "user", content: userPrompt },
    ],
  };

  if (!input.noSearch) {
    requestBody.max_tool_calls = 1;
    requestBody.tools = [{ type: "web_search_preview", search_context_size: "low" }];
    requestBody.include = ["web_search_call.action.sources"];
  }

  const resp = await fetchWithTransientRetry(
    "https://api.openai.com/v1/responses",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${input.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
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

export async function runOpenAiFullChatProbe(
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
    "https://api.openai.com/v1/responses",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${input.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: spec.model,
        tools: [{ type: "web_search_preview", search_context_size: "medium" }],
        include: ["web_search_call.action.sources"],
        input: [{ role: "user", content: buyerPrompt }],
      }),
    },
    `OpenAI Full-Chat ${spec.model}`
  );

  const data = (await resp.json()) as OpenAiResponsesRawPayload;
  const decoded = parseOpenAiResponsePayload(data, {
    channelId: input.channelId,
    targetDomain: "",
    brandName: "",
    ownedAliases: [],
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
