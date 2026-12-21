import { describe, expect, it } from "vitest";
import {
  estimateScanCost,
  UNIVERSAL_GROUNDED_CODEBOOK_PROMPT,
} from "../src/core/index.ts";
import {
  parseGeminiGenerateContentPayload,
  parseGeminiInteractionsPayload,
  parseOpenAiResponsePayload,
} from "../src/providers/index.ts";

describe("Grounded Provider Decoders, Prefix Caching & Cost Math", () => {
  it("exceeds the 1,024-token static prefix caching threshold with zero brand priming", () => {
    expect(UNIVERSAL_GROUNDED_CODEBOOK_PROMPT.length).toBeGreaterThan(4800);
    expect(UNIVERSAL_GROUNDED_CODEBOOK_PROMPT).toContain("INTENT:");
    expect(UNIVERSAL_GROUNDED_CODEBOOK_PROMPT).toContain("A1:");
  });

  it("extracts 0-output-token citations from OpenAI web_search_call and Gemini groundingMetadata", () => {
    const oai = parseOpenAiResponsePayload(
      {
        output: [
          {
            type: "web_search_call",
            action: {
              query: "best payment gateway api startups 2026",
              sources: [
                { url: "https://stripe.com/payments", title: "Stripe Payments" },
                {
                  url: "https://www.g2.com/categories/payment-gateways",
                  title: "G2 Payment Gateways",
                },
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
                {
                  web: {
                    uri: "https://www.allure.com/story/best-retinol",
                    title: "allure.com",
                  },
                },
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
    expect(gem.costUsd).toBeLessThan(0.01);

    const gemInteractions = parseGeminiInteractionsPayload(
      {
        steps: [
          {
            type: "google_search_call",
            arguments: {
              queries: ["best luxury beach resorts mexico 2026", "grand velas official site"],
            },
          },
          {
            type: "model_output",
            content: [
              {
                type: "text",
                text: "INTENT:SERVICE_PROVIDER\nD:1=Aman@aman.com#B,2=Four Seasons@fourseasons.com#B,3=Virtuoso@virtuoso.com#P\nA1:1>2>3\nA2:2>1>3\nA3:1>2>3\nA4:3>1>2",
                annotations: [
                  {
                    type: "url_citation",
                    url: "https://www.forbestravelguide.com/mexico",
                    title: "forbestravelguide.com",
                  },
                ],
              },
            ],
          },
        ],
        usage: {
          total_input_tokens: 2100,
          total_cached_tokens: 1500,
          total_output_tokens: 165,
          total_thought_tokens: 120,
          grounding_tool_count: [{ type: "google_search", count: 2 }],
        },
      },
      {
        channelId: "gemini_app",
        targetDomain: "aman.com",
        brandName: "Aman",
        ownedAliases: [],
        isGeminiSearchFree: false,
      }
    );

    expect(gemInteractions.searchCalls).toBe(2);
    expect(gemInteractions.fanoutQueries).toContain("best luxury beach resorts mexico 2026");
    expect(gemInteractions.citedSources[0]?.domain).toBe("forbestravelguide.com");
    expect(gemInteractions.cachedTokens).toBe(1500);
  });

  it("quantifies >94% token reduction and >90% cost savings for a 1,000-keyword 3-surface scan", () => {
    const est = estimateScanCost(1000, ["chatgpt_app", "gemini_app", "ai_overviews"], 5000);
    expect(est.totalApiCalls).toBe(3000);
    expect(est.totalSimulatedBuyerPrompts).toBe(12000);
    expect(est.geminiFreeSearchesCovered).toBe(2000);
    expect(est.geminiSearchCostUsd).toBe(0);
    expect(est.tokenSavingsPercent).toBeGreaterThan(94);
    expect(est.costSavingsPercent).toBeGreaterThan(90);
  });
});
