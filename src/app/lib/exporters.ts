/**
 * Keyword Batch Parsers, 1,000-Keyword Scale Expander & CSV/JSON Exporters.
 */

import {
  getPresetKeywordsWithClusters,
  type BenchmarkPresetId,
} from "../../benchmarks/index.ts";
import type { AggregatedBenchmark } from "../../core/index.ts";

export function parseKeywordLines(rawText: string): Array<{ keyword: string; cluster: string }> {
  const seen = new Set<string>();
  const out: Array<{ keyword: string; cluster: string }> = [];
  for (const rawLine of rawText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const [kwPart, clusterPart] = line.split("|");
    const kw = (kwPart ?? "").trim();
    if (!kw) continue;
    const key = kw.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      keyword: kw,
      cluster: (clusterPart ?? "").trim() || "Custom Batch",
    });
    if (out.length >= 2500) break;
  }
  return out;
}

export function buildThousandKeywordScaleList(presetId: BenchmarkPresetId): string {
  const base = getPresetKeywordsWithClusters(presetId);
  const modifiers = [
    "",
    "best ",
    "top rated ",
    "affordable ",
    "enterprise ",
    "for small business",
    "comparison 2026",
    "alternatives",
    "reviews and pricing",
    "trusted providers",
  ];
  const lines: string[] = [];
  const seen = new Set<string>();

  for (const mod of modifiers) {
    for (const item of base) {
      const kw = mod.endsWith(" ")
        ? `${mod}${item.keyword}`
        : mod
        ? `${item.keyword} ${mod}`
        : item.keyword;
      const clean = kw.trim();
      if (!seen.has(clean.toLowerCase())) {
        seen.add(clean.toLowerCase());
        lines.push(`${clean} | ${item.cluster}`);
        if (lines.length >= 1000) return lines.join("\n");
      }
    }
  }
  return lines.join("\n");
}

function downloadBlob(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function exportBenchmarkCsv(
  aggregated: AggregatedBenchmark,
  targetDomain: string
): void {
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
    "top_entities",
    "cited_domains",
  ].join(",");

  const lines = aggregated.filteredRows.map((r) => {
    const topEnts = r.entities
      .slice(0, 5)
      .map((e) => `${e.name} (${e.overallSov}%)`)
      .join("; ");
    const cites = r.citedSources.map((c) => c.domain).join("; ");
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    return [
      esc(r.keyword),
      esc(r.cluster),
      r.channel,
      r.model,
      r.intent,
      r.targetCommercialSov,
      r.aggregatorSov,
      r.inputTokens,
      r.cachedTokens,
      r.outputTokens,
      r.thoughtTokens,
      r.costUsd,
      esc(topEnts),
      esc(cites),
    ].join(",");
  });

  downloadBlob(
    `fullmention-${targetDomain}-benchmark.csv`,
    [header, ...lines].join("\n"),
    "text/csv;charset=utf-8"
  );
}

export function exportBenchmarkJson(
  aggregated: AggregatedBenchmark,
  brandName: string,
  targetDomain: string
): void {
  downloadBlob(
    `fullmention-${targetDomain}-benchmark.json`,
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        targetBrand: brandName,
        targetDomain,
        kpis: aggregated.kpis,
        commercialLeaderboard: aggregated.commercialLeaderboard.slice(0, 25),
        citationOpportunities: aggregated.citationOpportunities,
        rows: aggregated.filteredRows,
      },
      null,
      2
    ),
    "application/json"
  );
}
