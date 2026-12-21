/**
 * Shared Types, Citation Deduplication & Exponential Retry Helper for Grounded LLM Providers.
 *
 * Uses only Web-Standard `fetch()` and `AbortSignal.timeout()` so `src/providers/` runs
 * identically inside Cloudflare Workers, Node.js 22+, Deno, and Bun.
 */

import {
  cleanDomain,
  type BuyerAngleId,
  type ChannelId,
  type CitedSource,
  type IntentType,
  type ParsedCodebookOutput,
} from "../core/index.ts";

export interface ProviderProbeInput {
  keyword: string;
  country: string;
  language: string;
  channelId: ChannelId;
  apiKey: string;
  targetDomain: string;
  brandName: string;
  ownedAliases: string[];
  isGeminiSearchFree: boolean;
  /** Optional override for benchmarking alternative codebook prompt revisions (e.g. v7). */
  systemPromptOverride?: string;
  /** Optional prompt cache key version tag (defaults to "v6"). */
  cacheKeyVersion?: string;
  /** Optional sampling temperature override (used for N>1 noise-floor / consensus runs). */
  temperatureOverride?: number;
  /** Optional parametric ("Brain-Only") mode: disables live web search tools ($0 search cost). */
  noSearch?: boolean;
}

export interface ProviderProbeOutput {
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

export interface FullChatProbeInput {
  keyword: string;
  intent?: IntentType;
  angle?: BuyerAngleId;
  country: string;
  language: string;
  channelId: ChannelId;
  apiKey: string;
  isGeminiSearchFree: boolean;
}

export function deduplicateSources(sources: CitedSource[], maxItems = 20): CitedSource[] {
  const seen = new Set<string>();
  const out: CitedSource[] = [];

  for (const src of sources) {
    const domain = cleanDomain(src.domain || src.url);
    if (!domain || domain.includes("vertexaisearch.cloud.google.com")) continue;

    const dedupeKey = src.url || domain;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    out.push({
      domain,
      url: src.url,
      title: (src.title || domain).slice(0, 140),
    });
    if (out.length >= maxItems) break;
  }

  return out;
}

export async function fetchWithTransientRetry(
  url: string,
  init: RequestInit,
  label: string,
  maxAttempts = 3
): Promise<Response> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const resp = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(180_000),
      });
      if (resp.ok) return resp;

      if ((resp.status === 429 || resp.status >= 500) && attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
        continue;
      }

      const errText = await resp.text();
      throw new Error(`${label} HTTP ${resp.status}: ${errText.slice(0, 240)}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable =
        /timeout|aborted|network|fetch failed|ECONNRESET|ETIMEDOUT/i.test(msg);
      if (isRetryable && attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 2500 * attempt));
        continue;
      }
      throw err;
    }
  }

  throw new Error(`${label} failed after ${maxAttempts} attempts`);
}
