/**
 * Browser Download Adapters & 1,000-Keyword Scale Expander.
 *
 * Delegates CSV/JSON formatting and keyword parsing directly to `src/core/serializers.ts`
 * so the Web UI and CLI produce byte-identical exports.
 */

import {
  getPresetKeywordsWithClusters,
  type BenchmarkPresetId,
} from "../../benchmarks/index.ts";
import {
  parseKeywordBatchText,
  serializeBenchmarkCsv,
  serializeBenchmarkJson,
  type AggregatedBenchmark,
  type KeywordClusterPair,
} from "../../core/index.ts";

export function parseKeywordLines(rawText: string): KeywordClusterPair[] {
  return parseKeywordBatchText(rawText, "Custom Batch", 2500);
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

function triggerBrowserDownload(filename: string, content: string, mimeType: string): void {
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
  triggerBrowserDownload(
    `fullmention-${targetDomain}-benchmark.csv`,
    serializeBenchmarkCsv(aggregated),
    "text/csv;charset=utf-8"
  );
}

export function exportBenchmarkJson(
  aggregated: AggregatedBenchmark,
  brandName: string,
  targetDomain: string
): void {
  triggerBrowserDownload(
    `fullmention-${targetDomain}-benchmark.json`,
    serializeBenchmarkJson(aggregated, brandName, targetDomain),
    "application/json"
  );
}
