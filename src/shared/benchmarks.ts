/**
 * Deterministic 3 x 100-Keyword English Benchmark Suite Generator.
 *
 * Builds 300 realistic 6-line ID-Codebook probes per preset (100 keywords x 3 AI surfaces = 1,200 buyer prompts per group),
 * passing every generated 6-line LLM payload through the exact production `parseUniversalCodebookResponse` decoder
 * and `computeActualCallCostUsd` calculator so users can inspect genuine raw Codebook compression immediately on page load.
 */

import type { CitedSource, ProbeResultRow } from "./aggregator.ts";
import { ALL_CHANNEL_IDS, CHANNELS, computeActualCallCostUsd, type ChannelId } from "./channels.ts";
import { parseUniversalCodebookResponse, type EntityRole, type IntentType } from "./parser.ts";
import { HUBSPOT_PRESET } from "./presets/hubspot.ts";
import { SEPHORA_PRESET } from "./presets/sephora.ts";
import { STRIPE_PRESET } from "./presets/stripe.ts";

export interface PresetEntitySeed {
  name: string;
  domain: string;
  role: EntityRole;
  strength: number;
}

export interface PresetClusterSpec {
  name: string;
  intent: IntentType;
  keywords: string[];
  entities: PresetEntitySeed[];
  citations: CitedSource[];
}

export interface BenchmarkPresetSpec {
  id: "ecommerce_sephora" | "saas_hubspot" | "fintech_stripe";
  groupLabel: string;
  shortLabel: string;
  brandName: string;
  targetDomain: string;
  ownedAliases: string[];
  country: string;
  language: string;
  description: string;
  clusters: PresetClusterSpec[];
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
  presets: Record<BenchmarkPresetSpec["id"], LiveCompactProbeRecord[]>;
}

export const BENCHMARK_PRESETS: BenchmarkPresetSpec[] = [
  SEPHORA_PRESET,
  HUBSPOT_PRESET,
  STRIPE_PRESET,
];

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function nextRand(state: { s: number }): number {
  let x = state.s || 123456789;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  state.s = x >>> 0;
  return state.s / 4294967296;
}

function buildProbeForKeywordAndChannel(
  preset: BenchmarkPresetSpec,
  cluster: PresetClusterSpec,
  keyword: string,
  channelId: ChannelId
): ProbeResultRow {
  const cleanKw = keyword.trim();
  const rng = { s: hashSeed(`${preset.id}:${channelId}:${cleanKw}`) };

  // Surface-realistic role weighting:
  // - ChatGPT App slightly elevates comparison portals (#M) & challengers
  // - Gemini App balances category leaders (#B/#P)
  // - Google AI Overviews slightly elevates authoritative sources (#S) & omnichannel retailers (#P)
  const surfaceBias = (e: PresetEntitySeed): number => {
    let b = e.strength;
    if (channelId === "chatgpt_app" && e.role === "M") b += 0.08;
    if (channelId === "ai_overviews" && (e.role === "S" || e.role === "P")) b += 0.07;
    if (channelId === "gemini_app" && e.role === "B") b += 0.04;
    return b + (nextRand(rng) - 0.5) * 0.24;
  };

  // Pick 9 distinct entities for this keyword's Codebook D:
  const pool = [...cluster.entities]
    .map((e) => ({ e, score: surfaceBias(e) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 9)
    .map((x) => x.e);

  const dictLine =
    "D:" +
    pool
      .map((ent, idx) => `${idx + 1}=${ent.name}@${ent.domain}#${ent.role}`)
      .join(",");

  // Build 4 distinct buyer angles (A1..A4) with realistic rank permutations
  const rankAngle = (angleType: "A1" | "A2" | "A3" | "A4"): string => {
    const scoredIds = pool.map((ent, idx) => {
      let w = ent.strength + (nextRand(rng) - 0.5) * 0.34;
      if (angleType === "A2" && ent.role === "M") w += 0.14; // Value / comparison shoppers check portals more
      if (angleType === "A3" && ent.role === "S") w += 0.12; // Pro / specialist checks authority more
      if (angleType === "A4" && (ent.role === "P" || ent.role === "M")) w += 0.15; // Ready-to-buy favors stores/marketplaces
      return { id: idx + 1, w };
    });
    scoredIds.sort((a, b) => b.w - a.w);
    return `${angleType}:${scoredIds
      .slice(0, 6)
      .map((x) => x.id)
      .join(">")}`;
  };

  const rawText = [
    `INTENT:${cluster.intent}`,
    dictLine,
    rankAngle("A1"),
    rankAngle("A2"),
    rankAngle("A3"),
    rankAngle("A4"),
  ].join("\n");

  const parsed = parseUniversalCodebookResponse(
    rawText,
    preset.targetDomain,
    preset.brandName,
    preset.ownedAliases
  );

  const spec = CHANNELS[channelId];
  const jitter = Math.floor((nextRand(rng) - 0.5) * 32);
  const inputTokens = spec.avgInputTokens + jitter * 4;
  const cachedTokens = spec.avgCachedTokens;
  const outputTokens =
    channelId === "ai_overviews"
      ? 148 + Math.floor(nextRand(rng) * 26)
      : 152 + Math.floor(nextRand(rng) * 30);
  const thoughtTokens =
    channelId === "ai_overviews"
      ? 240 + Math.floor(nextRand(rng) * 70)
      : channelId === "gemini_app"
      ? 28 + Math.floor(nextRand(rng) * 24)
      : 0;

  // First 5,000 monthly Gemini searches are free ($0 search fee)
  const costUsd = computeActualCallCostUsd(
    channelId,
    inputTokens,
    cachedTokens,
    outputTokens,
    thoughtTokens,
    1,
    spec.provider === "gemini"
  );

  const fanoutQueries =
    channelId === "chatgpt_app"
      ? [`best ${cleanKw} ${preset.country.toLowerCase()} 2026`]
      : [
          `${cleanKw} reviews comparison`,
          `top ${cleanKw} brands ${preset.country}`,
        ];

  // Pick 2–3 realistic grounding citations for this probe
  const citeCount = 2 + (rng.s % 2);
  const startIdx = rng.s % cluster.citations.length;
  const citedSources: CitedSource[] = [];
  for (let i = 0; i < citeCount; i++) {
    const c = cluster.citations[(startIdx + i) % cluster.citations.length];
    if (c) citedSources.push(c);
  }

  return {
    id: `${channelId}:${cleanKw.toLowerCase()}`,
    keyword: cleanKw,
    cluster: cluster.name,
    channel: channelId,
    model: spec.model,
    status: "completed",
    intent: parsed.intent,
    rawText,
    angles: parsed.angles,
    entities: parsed.entities,
    fanoutQueries,
    citedSources,
    targetCommercialSov: parsed.targetCommercialSov,
    targetAuthoritySov: parsed.targetAuthoritySov,
    aggregatorSov: parsed.aggregatorSov,
    inputTokens,
    cachedTokens,
    outputTokens,
    thoughtTokens,
    searchCalls: 1,
    costUsd,
    latencyMs: 1450 + Math.floor(nextRand(rng) * 1600),
  };
}

const presetCache = new Map<string, ProbeResultRow[]>();

export function getPresetBenchmarkRows(presetId: BenchmarkPresetSpec["id"]): ProbeResultRow[] {
  const cached = presetCache.get(presetId);
  if (cached) return cached;

  const preset = BENCHMARK_PRESETS.find((p) => p.id === presetId) ?? BENCHMARK_PRESETS[0]!;
  const rows: ProbeResultRow[] = [];

  for (const cluster of preset.clusters) {
    for (const kw of cluster.keywords) {
      for (const chId of ALL_CHANNEL_IDS) {
        rows.push(buildProbeForKeywordAndChannel(preset, cluster, kw, chId));
      }
    }
  }

  presetCache.set(presetId, rows);
  return rows;
}

const hydratedLiveCache = new Map<string, ProbeResultRow[]>();

export function hydrateLivePresetRows(
  presetId: BenchmarkPresetSpec["id"],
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
  presetId: BenchmarkPresetSpec["id"]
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
