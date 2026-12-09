import fs from "node:fs";
import { describe, expect, it } from "vitest";
import {
  BENCHMARK_PRESETS,
  hydrateLivePresetRows,
  type GroundTruthBenchmarkPayload,
  type LiveBenchmarks900Payload,
} from "../src/benchmarks/index.ts";
import { aggregateProbeResults } from "../src/core/index.ts";

describe("Empirical Live API Benchmarks (900 Codebook Calls + 360 Ground-Truth Chats)", () => {
  it("defines 3 English industry catalogs with 100 unique keywords each", () => {
    expect(BENCHMARK_PRESETS.length).toBe(3);

    expect(BENCHMARK_PRESETS.map((p) => p.targetDomain)).toEqual([
      "sephora.com",
      "hubspot.com",
      "stripe.com",
    ]);

    for (const preset of BENCHMARK_PRESETS) {
      const allKeywords = preset.clusters.flatMap((c) =>
        c.keywords.map((k) => k.trim().toLowerCase())
      );
      expect(allKeywords.length).toBe(100);
      expect(new Set(allKeywords).size).toBe(100);
    }
  });

  it("hydrates all 900 real live grounded Codebook v6 API responses across Sephora, HubSpot & Stripe", () => {
    const raw = fs.readFileSync("public/benchmarks-900-live.json", "utf-8");
    const live900 = JSON.parse(raw) as LiveBenchmarks900Payload;
    expect(live900.totalProbes).toBe(900);
    expect(live900.totalBuyerPrompts).toBe(3600);

    for (const preset of BENCHMARK_PRESETS) {
      const hydrated = hydrateLivePresetRows(preset.id, live900);
      expect(hydrated.length).toBe(300);

      const agg = aggregateProbeResults(hydrated, preset.targetDomain, "all", "all");
      expect(agg.kpis.uniqueKeywords).toBe(100);
      expect(agg.kpis.evaluatedBuyerPrompts).toBe(1200);
      expect(agg.kpis.commercialSov).toBeGreaterThan(5);
      expect(agg.kpis.avgOutputTokensPerPrompt).toBeLessThan(80);
      expect(agg.kpis.tokenReductionPercent).toBeGreaterThan(94);
      expect(agg.kpis.costSavingsPercent).toBeGreaterThan(90);
    }
  });

  it("validates the 360 real full-text consumer chats against 90 Codebook v6 probes (>=94% cosine)", () => {
    const raw = fs.readFileSync("public/ground-truth-30.json", "utf-8");
    const gt = JSON.parse(raw) as GroundTruthBenchmarkPayload;

    expect(gt.totals.gtFullTextChats).toBe(360);
    expect(gt.totals.codebookProbes).toBe(90);
    expect(gt.totals.textTokenReductionPercent).toBeGreaterThan(95);
    expect(gt.pairs.length).toBe(90);

    for (const group of gt.groupSummaries) {
      expect(group.macroCosinePercent).toBeGreaterThanOrEqual(94);
      expect(Math.abs(group.biasPp)).toBeLessThanOrEqual(2.0);
    }
  });
});
