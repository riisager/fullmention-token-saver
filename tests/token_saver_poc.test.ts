import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { aggregateProbeResults } from "../src/shared/aggregator.ts";
import {
  BENCHMARK_PRESETS,
  getPresetBenchmarkRows,
  hydrateLivePresetRows,
  type LiveBenchmarks900Payload,
} from "../src/shared/benchmarks.ts";
import { estimateScanCost } from "../src/shared/channels.ts";
import type { GroundTruthBenchmarkPayload } from "../src/shared/groundTruthSummary.ts";
import { parseUniversalCodebookResponse } from "../src/shared/parser.ts";
import {
  parseGeminiGenerateContentPayload,
  parseOpenAiResponsePayload,
  UNIVERSAL_GROUNDED_CODEBOOK_PROMPT,
} from "../src/worker/engine.ts";
import workerApp from "../src/worker/index.ts";

describe("FullMention OSS Token-Saver PoC Engine", () => {
  it("exceeds 1,024-token prefix caching threshold with zero matas.dk priming", () => {
    expect(UNIVERSAL_GROUNDED_CODEBOOK_PROMPT.length).toBeGreaterThan(4800);
    expect(UNIVERSAL_GROUNDED_CODEBOOK_PROMPT.toLowerCase()).not.toContain("matas");
  });

  it("decodes 6-line ID-Codebook into calibrated Commercial, Authority & Aggregator SoV", () => {
    const sample = [
      "INTENT:SOFTWARE_DIGITAL",
      "D:1=HubSpot@hubspot.com#B,2=Salesforce@salesforce.com#B,3=Pipedrive@pipedrive.com#B,4=G2@g2.com#M,5=Gartner@gartner.com#S,6=Zoho CRM@zoho.com#B",
      "A1:1>2>3>6>4>5",
      "A2:3>1>6>4>2>5",
      "A3:2>1>5>3>4>6",
      "A4:1>4>2>3>6>5",
    ].join("\n");

    const parsed = parseUniversalCodebookResponse(sample, "hubspot.com", "HubSpot", [
      "Marketing Hub",
    ]);

    expect(parsed.intent).toBe("SOFTWARE_DIGITAL");
    expect(parsed.codebook.length).toBe(6);
    expect(parsed.targetCommercialSov).toBeGreaterThan(30);
    expect(parsed.aggregatorSov).toBeGreaterThan(0);
    expect(parsed.entities[0]?.isTarget).toBe(true);
  });

  it("extracts 0-output-token citations from OpenAI & Gemini grounding metadata", () => {
    const oai = parseOpenAiResponsePayload(
      {
        output: [
          {
            type: "web_search_call",
            action: {
              query: "best payment gateway api startups 2026",
              sources: [
                { url: "https://stripe.com/payments", title: "Stripe Payments" },
                { url: "https://www.g2.com/categories/payment-gateways", title: "G2 Payment Gateways" },
              ],
            },
          },
          {
            type: "message",
            content: [
              {
                type: "output_text",
                text: "INTENT:SOFTWARE_DIGITAL\nD:1=Stripe@stripe.com#B,2=Adyen@adyen.com#B,3=G2@g2.com#M\nA1:1>2>3\nA2:1>3>2\nA3:2>1>3\nA4:1>2>3",
              },
            ],
          },
        ],
        usage: {
          input_tokens: 5400,
          input_tokens_details: { cached_tokens: 1280 },
          output_tokens: 142,
          output_tokens_details: { reasoning_tokens: 0 },
        },
      },
      {
        channelId: "chatgpt_app",
        targetDomain: "stripe.com",
        brandName: "Stripe",
        ownedAliases: [],
      }
    );

    expect(oai.searchCalls).toBe(1);
    expect(oai.fanoutQueries).toContain("best payment gateway api startups 2026");
    expect(oai.citedSources.map((s) => s.domain)).toContain("g2.com");
    expect(oai.cachedTokens).toBe(1280);
    expect(oai.outputTokens).toBe(142);

    const gem = parseGeminiGenerateContentPayload(
      {
        candidates: [
          {
            content: {
              parts: [
                {
                  text: "INTENT:RETAIL_PRODUCT\nD:1=Sephora@sephora.com#P,2=Ulta Beauty@ulta.com#P,3=Allure@allure.com#S\nA1:1>2>3\nA2:2>1>3\nA3:1>3>2\nA4:1>2>3",
                },
              ],
            },
            groundingMetadata: {
              webSearchQueries: ["best retinol serum store us"],
              groundingChunks: [
                { web: { uri: "https://www.allure.com/story/best-retinol", title: "allure.com" } },
              ],
            },
          },
        ],
        usageMetadata: {
          promptTokenCount: 1410,
          cachedContentTokenCount: 1150,
          candidatesTokenCount: 138,
          thoughtsTokenCount: 45,
        },
      },
      {
        channelId: "gemini_app",
        targetDomain: "sephora.com",
        brandName: "Sephora",
        ownedAliases: [],
        isGeminiSearchFree: true,
      }
    );

    expect(gem.citedSources[0]?.domain).toBe("allure.com");
    expect(gem.costUsd).toBeLessThan(0.01); // $0 search fee under 5,000/mo free Gemini quota!
  });

  it("quantifies >90% token & cost savings for a 1,000-keyword 3-channel scan", () => {
    const est = estimateScanCost(1000, ["chatgpt_app", "gemini_app", "ai_overviews"], 5000);
    expect(est.totalApiCalls).toBe(3000);
    expect(est.totalSimulatedBuyerPrompts).toBe(12000);
    expect(est.geminiFreeSearchesCovered).toBe(2000);
    expect(est.geminiSearchCostUsd).toBe(0);
    expect(est.tokenSavingsPercent).toBeGreaterThan(94);
    expect(est.costSavingsPercent).toBeGreaterThan(90);
  });

  it("enforces stateless zero-storage BYOK headers on /api/health and /api/probe", async () => {
    const healthResp = await workerApp.request("/api/health");
    expect(healthResp.status).toBe(200);
    const health = (await healthResp.json()) as { keyStorage: string; architecture: string };
    expect(health.keyStorage).toBe("none");
    expect(health.architecture).toBe("zero-storage-stateless-byok");

    const missingKeyResp = await workerApp.request("/api/probe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        keyword: "online payment gateway",
        channelId: "chatgpt_app",
        brandName: "Stripe",
        targetDomain: "stripe.com",
      }),
    });
    expect(missingKeyResp.status).toBe(401);
  });

  it("includes 3 English industry benchmark presets with strictly 100 unique keywords each (zero matas.dk)", () => {
    expect(BENCHMARK_PRESETS.length).toBe(3);

    for (const preset of BENCHMARK_PRESETS) {
      expect(preset.targetDomain.toLowerCase()).not.toContain("matas");
      const allKeywords = preset.clusters.flatMap((c) => c.keywords.map((k) => k.trim().toLowerCase()));
      expect(allKeywords.length).toBe(100);
      expect(new Set(allKeywords).size).toBe(100);

      const rows = getPresetBenchmarkRows(preset.id);
      expect(rows.length).toBe(300); // 100 keywords x 3 AI surfaces
      const agg = aggregateProbeResults(rows, preset.targetDomain, "all", "all");
      expect(agg.kpis.uniqueKeywords).toBe(100);
      expect(agg.kpis.evaluatedBuyerPrompts).toBe(1200);
      expect(agg.kpis.commercialSov).toBeGreaterThan(10);
      expect(agg.kpis.tokenReductionPercent).toBeGreaterThan(94);
      expect(agg.kpis.costSavingsPercent).toBeGreaterThan(90);
    }
  });

  it("bundles the empirical 360-chat vs 90-Codebook-v6 Ground-Truth dataset with >=94% macro cosine", () => {
    const raw = fs.readFileSync("public/ground-truth-30.json", "utf-8");
    const gt = JSON.parse(raw) as GroundTruthBenchmarkPayload;
    expect(gt.totals.gtFullTextChats).toBe(360);
    expect(gt.totals.codebookProbes).toBe(90);
    expect(gt.totals.textTokenReductionPercent).toBeGreaterThan(95);
    expect(gt.pairs.length).toBe(90);
    for (const g of gt.groupSummaries) {
      expect(g.macroCosinePercent).toBeGreaterThanOrEqual(94);
      expect(Math.abs(g.biasPp)).toBeLessThanOrEqual(2.0);
    }
  });

  it("bundles all 900 real live grounded Codebook v6 API responses across the 3 x 100-keyword benchmarks", () => {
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
    }
  });
});
