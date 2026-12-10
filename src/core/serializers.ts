/**
 * Canonical Batch Parsers, Gap Selectors & CSV/JSON Snapshot Serializers.
 *
 * Shared identically by the Browser Web App (`src/app/`) and the Headless CLI (`src/cli/`)
 * so exports never drift across runtimes.
 */

import type {
  AggregatedBenchmark,
  BenchmarkExportSnapshot,
  ChannelId,
  ProbeResultRow,
} from "./types.ts";

export interface KeywordClusterPair {
  keyword: string;
  cluster: string;
}

/**
 * Parses newline-separated `keyword | optional_cluster` lines with case-insensitive deduplication.
 * Lines beginning with `#` are treated as comments.
 */
export function parseKeywordBatchText(
  rawText: string,
  defaultCluster = "Custom Batch",
  maxKeywords = 2500
): KeywordClusterPair[] {
  const seen = new Set<string>();
  const out: KeywordClusterPair[] = [];

  for (const rawLine of rawText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const [kwPart, clusterPart] = line.split("|");
    const keyword = (kwPart ?? "").trim();
    if (!keyword) continue;

    const dedupeKey = keyword.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    out.push({
      keyword,
      cluster: (clusterPart ?? "").trim() || defaultCluster,
    });
    if (out.length >= maxKeywords) break;
  }

  return out;
}

/**
 * Selects the highest-priority gap keywords (lowest target Share of Voice, tie-broken by
 * competitor entity density) for Stage-2 Qualitative Full-Chat Deep Dives.
 */
export function selectTopGapRowsForDeepDive(
  rows: ProbeResultRow[],
  maxKeywords: number,
  channels: ChannelId[]
): ProbeResultRow[] {
  if (maxKeywords <= 0) return [];

  const byKeyword = new Map<string, ProbeResultRow[]>();
  for (const row of rows) {
    if (row.status !== "completed" || !channels.includes(row.channel)) continue;
    const key = row.keyword.toLowerCase();
    const list = byKeyword.get(key) ?? [];
    list.push(row);
    byKeyword.set(key, list);
  }

  return Array.from(byKeyword.values())
    .map((group) => ({
      rows: group,
      avgSov: group.reduce((sum, r) => sum + r.targetCommercialSov, 0) / group.length,
      competitorCount: group.reduce((sum, r) => sum + r.entities.length, 0),
    }))
    .sort((a, b) => a.avgSov - b.avgSov || b.competitorCount - a.competitorCount)
    .slice(0, maxKeywords)
    .flatMap((entry) => entry.rows);
}

/**
 * Builds the canonical JSON snapshot object consumed by all 16 FullMention AI Analysis Skills.
 */
export function buildBenchmarkExportSnapshot(
  aggregated: AggregatedBenchmark,
  brandName: string,
  targetDomain: string
): BenchmarkExportSnapshot {
  return {
    exportedAt: new Date().toISOString(),
    targetBrand: brandName,
    targetDomain,
    kpis: aggregated.kpis,
    commercialLeaderboard: aggregated.commercialLeaderboard.slice(0, 25),
    citationOpportunities: aggregated.citationOpportunities,
    rows: aggregated.filteredRows,
  };
}

export function serializeBenchmarkJson(
  aggregated: AggregatedBenchmark,
  brandName: string,
  targetDomain: string
): string {
  return JSON.stringify(buildBenchmarkExportSnapshot(aggregated, brandName, targetDomain), null, 2);
}

function escapeCsvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function serializeBenchmarkCsv(aggregated: AggregatedBenchmark): string {
  const header = [
    "keyword",
    "cluster",
    "channel",
    "model",
    "intent",
    "target_commercial_sov_pct",
    "aggregator_sov_pct",
    "input_tokens",
    "cached_tokens",
    "output_tokens",
    "thought_tokens",
    "cost_usd",
    "full_chats_captured",
    "top_entities",
    "cited_domains",
  ].join(",");

  const lines = aggregated.filteredRows.map((row) => {
    const topEntities = row.entities
      .slice(0, 5)
      .map((e) => `${e.name} (${e.overallSov}%)`)
      .join("; ");
    const citedDomains = row.citedSources.map((c) => c.domain).join("; ");

    return [
      escapeCsvCell(row.keyword),
      escapeCsvCell(row.cluster),
      row.channel,
      row.model,
      row.intent,
      row.targetCommercialSov,
      row.aggregatorSov,
      row.inputTokens,
      row.cachedTokens,
      row.outputTokens,
      row.thoughtTokens,
      row.costUsd,
      row.fullChats?.length ?? 0,
      escapeCsvCell(topEntities),
      escapeCsvCell(citedDomains),
    ].join(",");
  });

  return [header, ...lines].join("\n");
}
