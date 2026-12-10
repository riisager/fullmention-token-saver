import { describe, expect, it } from "vitest";
import {
  aggregateProbeResults,
  buildNaturalBuyerPrompt,
  type ProbeResultRow,
} from "../src/core/index.ts";
import {
  formatBenchmarkCsv,
  parseKeywordInput,
  resolveCliOptions,
  runCliScan,
  selectTopGapRowsForDeepDive,
} from "../src/cli/scan.ts";

describe("Native TypeScript CLI Batch Scanner", () => {
  it("parses inline keyword lists and resolves --preset dry-run options cleanly", async () => {
    const parsed = parseKeywordInput("online payment gateway | Payments, usage billing api | SaaS");
    expect(parsed).toEqual([
      { keyword: "online payment gateway", cluster: "Payments" },
      { keyword: "usage billing api", cluster: "SaaS" },
    ]);

    const opts = resolveCliOptions(["--preset", "fintech_stripe", "--dry-run"], {});
    expect(opts).not.toBeNull();
    expect(opts?.brandName).toBe("Stripe");
    expect(opts?.keywords.length).toBe(100);
    expect(opts?.dryRun).toBe(true);

    const dryResult = await runCliScan(opts!);
    expect(dryResult).toBeNull();
  });

  it("formats CSV export headers matching the Web UI schema", () => {
    const emptyAgg = aggregateProbeResults([], "stripe.com");
    const csv = formatBenchmarkCsv(emptyAgg);
    expect(csv).toContain("keyword,cluster,channel,model,intent,target_commercial_sov_pct");
  });

  it("supports --mode hybrid with --deep-dive-gaps and prioritizes 0% SoV gap keywords", async () => {
    const prompt = buildNaturalBuyerPrompt(
      "b2b subscription billing software",
      "SOFTWARE_DIGITAL",
      "A3",
      "United States",
      "English"
    );
    expect(prompt).toContain("enterprise or high-scale technical team");
    expect(prompt).toContain("b2b subscription billing software");

    const hybridOpts = resolveCliOptions(
      [
        "--preset",
        "fintech_stripe",
        "--mode",
        "hybrid",
        "--deep-dive-gaps",
        "12",
        "--angles",
        "A1,A3",
        "--dry-run",
      ],
      {}
    );
    expect(hybridOpts?.mode).toBe("hybrid");
    expect(hybridOpts?.deepDiveGaps).toBe(12);
    expect(hybridOpts?.angles).toEqual(["A1", "A3"]);
    expect(await runCliScan(hybridOpts!)).toBeNull();

    const makeStubRow = (kw: string, sov: number): ProbeResultRow => ({
      id: `chatgpt_app:${kw}`,
      keyword: kw,
      cluster: "Billing",
      channel: "chatgpt_app",
      model: "gpt-6.2-sol",
      status: "completed",
      intent: "SOFTWARE_DIGITAL",
      rawText: "",
      angles: {},
      entities: [],
      fanoutQueries: [],
      citedSources: [],
      targetCommercialSov: sov,
      targetAuthoritySov: 0,
      aggregatorSov: 0,
      inputTokens: 100,
      cachedTokens: 0,
      outputTokens: 150,
      thoughtTokens: 0,
      searchCalls: 1,
      costUsd: 0.01,
      latencyMs: 500,
    });

    const selected = selectTopGapRowsForDeepDive(
      [makeStubRow("leader keyword", 48), makeStubRow("zero gap keyword", 0), makeStubRow("weak keyword", 9)],
      2,
      ["chatgpt_app"]
    );
    expect(selected.map((r) => r.keyword)).toEqual(["zero gap keyword", "weak keyword"]);
  });
});
