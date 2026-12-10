import { describe, expect, it } from "vitest";
import {
  aggregateProbeResults,
  buildBenchmarkExportSnapshot,
  parseKeywordBatchText,
  serializeBenchmarkCsv,
  type ProbeResultRow,
} from "../src/core/index.ts";

describe("Core Batch Parsers & Snapshot Serializers", () => {
  it("deduplicates keywords case-insensitively and ignores comment lines", () => {
    const parsed = parseKeywordBatchText(
      "# Payment topics\nStripe vs Adyen | Comparisons\nstripe vs adyen | Duplicate\n\n SaaS billing API \n",
      "Default Cluster"
    );
    expect(parsed).toEqual([
      { keyword: "Stripe vs Adyen", cluster: "Comparisons" },
      { keyword: "SaaS billing API", cluster: "Default Cluster" },
    ]);
  });

  it("produces identical JSON snapshot and CSV structures including full_chats_captured count", () => {
    const row: ProbeResultRow = {
      id: "chatgpt_app:stripe vs adyen",
      keyword: "stripe vs adyen",
      cluster: "Comparisons",
      channel: "chatgpt_app",
      model: "gpt-6.2-sol",
      status: "completed",
      intent: "SOFTWARE_DIGITAL",
      rawText: "INTENT:SOFTWARE_DIGITAL\nD:1=Stripe@stripe.com#B,2=Adyen@adyen.com#B\nA1:1>2",
      angles: { A1: ["stripe.com", "adyen.com"] },
      entities: [
        {
          canonicalKey: "stripe.com",
          name: "Stripe",
          domain: "stripe.com",
          role: "B",
          rawScore: 1,
          overallSov: 60.2,
          roleGroupSov: 60.2,
          angleAppearances: 1,
          bestRank: 1,
          isTarget: true,
        },
      ],
      fanoutQueries: ["stripe vs adyen 2026"],
      citedSources: [{ domain: "g2.com", url: "https://www.g2.com/compare", title: "G2" }],
      targetCommercialSov: 60.2,
      targetAuthoritySov: 0,
      aggregatorSov: 0,
      inputTokens: 1500,
      cachedTokens: 1200,
      outputTokens: 64,
      thoughtTokens: 0,
      searchCalls: 1,
      costUsd: 0.0112,
      latencyMs: 920,
      fullChats: [
        {
          angle: "A1",
          buyerPrompt: "What are the best stripe vs adyen solutions?",
          responseText: "Stripe leads for developer speed while Adyen excels in global enterprise acquiring.",
          fanoutQueries: ["stripe vs adyen"],
          citedSources: [],
          inputTokens: 45,
          outputTokens: 420,
          thoughtTokens: 0,
          searchCalls: 2,
          costUsd: 0.024,
          latencyMs: 1800,
          capturedAt: "2026-12-10T12:00:00.000Z",
        },
      ],
    };

    const agg = aggregateProbeResults([row], "stripe.com");
    const snapshot = buildBenchmarkExportSnapshot(agg, "Stripe", "stripe.com");
    expect(snapshot.targetBrand).toBe("Stripe");
    expect(snapshot.rows[0]?.fullChats?.length).toBe(1);

    const csv = serializeBenchmarkCsv(agg);
    expect(csv).toContain("full_chats_captured");
    expect(csv).toContain('"stripe vs adyen","Comparisons",chatgpt_app,gpt-6.2-sol');
  });
});
