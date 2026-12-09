/**
 * 3 x 100-Keyword English Benchmark Presets & Live 900-Call Hydration.
 *
 * Every benchmark row displayed in the UI comes from genuine, unmodified API calls
 * captured in `/benchmarks-900-live.json` (`300` keywords x `3` grounded AI surfaces = `900` live calls)
 * and decoded at runtime by the production `parseUniversalCodebookResponse` parser.
 * Zero synthetic PRNG or mock entity weights exist anywhere in this codebase.
 */

import {
  parseUniversalCodebookResponse,
  type ChannelId,
  type CitedSource,
  type ProbeResultRow,
} from "../core/index.ts";
import { HUBSPOT_PRESET } from "./catalog/hubspot.ts";
import { SEPHORA_PRESET } from "./catalog/sephora.ts";
import { STRIPE_PRESET } from "./catalog/stripe.ts";

export type BenchmarkPresetId = "ecommerce_sephora" | "saas_hubspot" | "fintech_stripe";

export interface PresetClusterTopics {
  name: string;
  keywords: string[];
}

export interface BenchmarkPresetSpec {
  id: BenchmarkPresetId;
  groupLabel: string;
  shortLabel: string;
  brandName: string;
  targetDomain: string;
  ownedAliases: string[];
  country: string;
  language: string;
  description: string;
  clusters: PresetClusterTopics[];
}

export interface LiveCompactProbeRecord {
  keyword: string;
  cluster: string;
  channel: ChannelId;
  model: string;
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

export interface LiveBenchmarks900Payload {
  capturedAt: string;
  totalProbes: number;
  totalBuyerPrompts: number;
  presets: Record<BenchmarkPresetId, LiveCompactProbeRecord[]>;
}

export const BENCHMARK_PRESETS: BenchmarkPresetSpec[] = [
  SEPHORA_PRESET,
  HUBSPOT_PRESET,
  STRIPE_PRESET,
];

const hydratedLiveCache = new Map<string, ProbeResultRow[]>();

/**
 * Hydrates raw 6-line LLM outputs from `/benchmarks-900-live.json` through
 * `parseUniversalCodebookResponse` so every Share-of-Voice figure is computed
 * transparently from the raw LLM text.
 */
export function hydrateLivePresetRows(
  presetId: BenchmarkPresetId,
  payload: LiveBenchmarks900Payload
): ProbeResultRow[] {
  const cacheKey = `${payload.capturedAt}:${presetId}`;
  const existing = hydratedLiveCache.get(cacheKey);
  if (existing) return existing;

  const preset = BENCHMARK_PRESETS.find((p) => p.id === presetId) ?? BENCHMARK_PRESETS[0]!;
  const rawList = payload.presets[presetId] ?? [];

  const hydrated: ProbeResultRow[] = rawList.map((rec) => {
    const parsed = parseUniversalCodebookResponse(
      rec.rawText,
      preset.targetDomain,
      preset.brandName,
      preset.ownedAliases
    );
    return {
      id: `${rec.channel}:${rec.keyword.toLowerCase()}`,
      keyword: rec.keyword,
      cluster: rec.cluster,
      channel: rec.channel,
      model: rec.model,
      status: "completed",
      intent: parsed.intent,
      rawText: rec.rawText,
      angles: parsed.angles,
      entities: parsed.entities,
      fanoutQueries: rec.fanoutQueries,
      citedSources: rec.citedSources,
      targetCommercialSov: parsed.targetCommercialSov,
      targetAuthoritySov: parsed.targetAuthoritySov,
      aggregatorSov: parsed.aggregatorSov,
      inputTokens: rec.inputTokens,
      cachedTokens: rec.cachedTokens,
      outputTokens: rec.outputTokens,
      thoughtTokens: rec.thoughtTokens,
      searchCalls: rec.searchCalls,
      costUsd: rec.costUsd,
      latencyMs: rec.latencyMs,
    };
  });

  hydratedLiveCache.set(cacheKey, hydrated);
  return hydrated;
}

export function getPresetKeywordsWithClusters(
  presetId: BenchmarkPresetId
): Array<{ keyword: string; cluster: string }> {
  const preset = BENCHMARK_PRESETS.find((p) => p.id === presetId) ?? BENCHMARK_PRESETS[0]!;
  const list: Array<{ keyword: string; cluster: string }> = [];
  for (const c of preset.clusters) {
    for (const kw of c.keywords) {
      list.push({ keyword: kw.trim(), cluster: c.name });
    }
  }
  return list;
}
