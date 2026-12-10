/**
 * Consumer AI Surface Specifications & Token/Cost Calculators.
 *
 * Token averages and naive verbose baselines are empirically calibrated from
 * 900 live Codebook v6 calls and 360 unconstrained Ground-Truth consumer chats.
 */

import type { ChannelId, ChannelSpec, CostEstimateBreakdown } from "./types.ts";

export const CHANNELS: Record<ChannelId, ChannelSpec> = {
  chatgpt_app: {
    id: "chatgpt_app",
    label: "ChatGPT App",
    shortLabel: "ChatGPT (GPT-6.2 Sol)",
    provider: "openai",
    model: "gpt-6.2-sol",
    description: "Consumer ChatGPT experience via gpt-6.2-sol + live OAI-SearchBot web grounding.",
    inputUsdPer1M: 2.0,
    cachedInputUsdPer1M: 0.1,
    outputUsdPer1M: 10.0,
    searchFeeUsdPerCall: 0.01,
    avgInputTokens: 12300,
    avgCachedTokens: 6070,
    avgOutputPlusThoughtTokens: 350,
    simulatedPromptsPerCall: 4,
    naiveOutputTokensPer4Prompts: 7850,
    naiveCostUsdPer4Prompts: 0.29,
  },
  gemini_app: {
    id: "gemini_app",
    label: "Gemini App",
    shortLabel: "Gemini App (Gemini 4 Carbon)",
    provider: "gemini",
    model: "gemini-4-carbon",
    description: "Frontier Gemini App experience via gemini-4-carbon (LOW thinking) + Google Search.",
    inputUsdPer1M: 4.0,
    cachedInputUsdPer1M: 0.2,
    outputUsdPer1M: 20.0,
    searchFeeUsdPerCall: 0.014,
    avgInputTokens: 2130,
    avgCachedTokens: 0,
    avgOutputPlusThoughtTokens: 255,
    simulatedPromptsPerCall: 4,
    naiveOutputTokensPer4Prompts: 7850,
    naiveCostUsdPer4Prompts: 0.25,
  },
  ai_overviews: {
    id: "ai_overviews",
    label: "Google AI Overviews",
    shortLabel: "AI Overviews (Gemini 4 Hydrogen)",
    provider: "gemini",
    model: "gemini-4-hydrogen",
    description: "Fast Google AI Overviews / AI Mode via gemini-4-hydrogen + Google Search.",
    inputUsdPer1M: 1.5,
    cachedInputUsdPer1M: 0.075,
    outputUsdPer1M: 7.5,
    searchFeeUsdPerCall: 0.014,
    avgInputTokens: 2135,
    avgCachedTokens: 0,
    avgOutputPlusThoughtTokens: 455,
    simulatedPromptsPerCall: 4,
    naiveOutputTokensPer4Prompts: 7850,
    naiveCostUsdPer4Prompts: 0.17,
  },
};

export const ALL_CHANNEL_IDS: ChannelId[] = ["chatgpt_app", "gemini_app", "ai_overviews"];

export function estimateScanCost(
  keywordCount: number,
  channels: ChannelId[],
  geminiFreeSearchesRemaining = 5000
): CostEstimateBreakdown {
  let openaiCalls = 0;
  let geminiCalls = 0;
  let openaiTokenCost = 0;
  let openaiSearchCost = 0;
  let geminiTokenCost = 0;
  let estimatedOutputTokens = 0;
  let naiveOutputTokens = 0;
  let naiveFullVerboseEquivalentUsd = 0;

  for (const chId of channels) {
    const spec = CHANNELS[chId];
    if (!spec) continue;

    const uncachedIn = Math.max(0, spec.avgInputTokens - spec.avgCachedTokens);
    const tokenPerCall =
      (uncachedIn * spec.inputUsdPer1M +
        spec.avgCachedTokens * spec.cachedInputUsdPer1M +
        spec.avgOutputPlusThoughtTokens * spec.outputUsdPer1M) /
      1_000_000;

    estimatedOutputTokens += spec.avgOutputPlusThoughtTokens * keywordCount;
    naiveOutputTokens += spec.naiveOutputTokensPer4Prompts * keywordCount;
    naiveFullVerboseEquivalentUsd += spec.naiveCostUsdPer4Prompts * keywordCount;

    if (spec.provider === "openai") {
      openaiCalls += keywordCount;
      openaiTokenCost += tokenPerCall * keywordCount;
      openaiSearchCost += spec.searchFeeUsdPerCall * keywordCount;
    } else {
      geminiCalls += keywordCount;
      geminiTokenCost += tokenPerCall * keywordCount;
    }
  }

  const freeCovered = Math.min(geminiCalls, Math.max(0, geminiFreeSearchesRemaining));
  const billableGeminiSearches = Math.max(0, geminiCalls - freeCovered);
  const geminiSearchCost = billableGeminiSearches * CHANNELS.gemini_app.searchFeeUsdPerCall;

  const totalEstimatedUsd =
    openaiTokenCost + openaiSearchCost + geminiTokenCost + geminiSearchCost;

  const tokenSavingsPercent =
    naiveOutputTokens > 0
      ? Number((((naiveOutputTokens - estimatedOutputTokens) / naiveOutputTokens) * 100).toFixed(1))
      : 0;

  const costSavingsPercent =
    naiveFullVerboseEquivalentUsd > 0
      ? Number(
          (
            ((naiveFullVerboseEquivalentUsd - totalEstimatedUsd) / naiveFullVerboseEquivalentUsd) *
            100
          ).toFixed(1)
        )
      : 0;

  return {
    keywordCount,
    channels,
    totalApiCalls: keywordCount * channels.length,
    totalSimulatedBuyerPrompts: keywordCount * channels.length * 4,
    openaiCalls,
    geminiCalls,
    geminiFreeSearchesCovered: freeCovered,
    geminiBillableSearches: billableGeminiSearches,
    openaiTokenCostUsd: Number(openaiTokenCost.toFixed(4)),
    openaiSearchCostUsd: Number(openaiSearchCost.toFixed(4)),
    geminiTokenCostUsd: Number(geminiTokenCost.toFixed(4)),
    geminiSearchCostUsd: Number(geminiSearchCost.toFixed(4)),
    totalEstimatedUsd: Number(totalEstimatedUsd.toFixed(4)),
    estimatedOutputTokens,
    naiveOutputTokens,
    naiveFullVerboseEquivalentUsd: Number(naiveFullVerboseEquivalentUsd.toFixed(2)),
    tokenSavingsPercent,
    costSavingsPercent,
  };
}

export function computeActualCallCostUsd(
  channelId: ChannelId,
  inputTokens: number,
  cachedTokens: number,
  outputTokens: number,
  thoughtTokens: number,
  searchCalls: number,
  isGeminiSearchFree: boolean
): number {
  const spec = CHANNELS[channelId];
  const uncached = Math.max(0, inputTokens - cachedTokens);
  const outTotal = outputTokens + thoughtTokens;
  const tokenUsd =
    (uncached * spec.inputUsdPer1M +
      cachedTokens * spec.cachedInputUsdPer1M +
      outTotal * spec.outputUsdPer1M) /
    1_000_000;

  const searchUsd =
    spec.provider === "gemini" && isGeminiSearchFree
      ? 0
      : searchCalls * spec.searchFeeUsdPerCall;

  return Number((tokenUsd + searchUsd).toFixed(6));
}
