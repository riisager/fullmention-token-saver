/**
 * Summary metrics & types for the empirically captured 30-Keyword / 360-Chat Ground-Truth Validation
 * (full transcript & 90-probe dataset served from `/ground-truth-30.json`).
 */

import type { ChannelId } from "./channels.ts";
import type { EntityRole, ScoredEntity } from "./parser.ts";

export interface GtChatTranscriptItem {
  angle: "A1" | "A2" | "A3" | "A4";
  prompt: string;
  answerExcerpt: string;
  outputTokens: number;
  thoughtTokens: number;
  extractedEntities: Array<{ name: string; domain: string; role: EntityRole }>;
}

export interface GroundTruthValidationPair {
  id: string;
  groupId: "ecommerce_sephora" | "saas_hubspot" | "fintech_stripe";
  groupName: string;
  brandName: string;
  targetDomain: string;
  cluster: string;
  keyword: string;
  channel: ChannelId;
  model: string;
  gtTargetSov: number;
  cbTargetSov: number;
  gtTotalOutputTokens: number;
  gtTotalCostUsd: number;
  gtSearchCalls: number;
  cbRawText: string;
  cbInputTokens: number;
  cbCachedTokens: number;
  cbOutputTokens: number;
  cbThoughtTokens: number;
  cbCostUsd: number;
  cbAngles: Record<string, string[]>;
  cbEntities: ScoredEntity[];
  cbFanoutQueries: string[];
  cbCitedSources: Array<{ domain: string; url: string; title: string }>;
  gtChats: GtChatTranscriptItem[];
}

export interface GroundTruthGroupSummary {
  groupId: "ecommerce_sephora" | "saas_hubspot" | "fintech_stripe";
  groupName: string;
  brandName: string;
  targetDomain: string;
  gtTargetSov: number;
  v5TargetSov: number;
  v6TargetSov: number;
  biasPp: number;
  maePp: number;
  macroCosinePercent: number;
}

export interface GroundTruthBenchmarkPayload {
  capturedAt: string;
  totals: {
    keywordsEvaluated: number;
    gtFullTextChats: number;
    codebookProbes: number;
    gtTextOutputTokens: number;
    gtTotalGeneratedTokens: number;
    gtWebSearchCalls: number;
    gtMeasuredCostUsd: number;
    cbTextOutputTokens: number;
    cbTotalGeneratedTokens: number;
    cbCachedPrefixTokens: number;
    cbWebSearchCalls: number;
    cbMeasuredCostUsd: number;
    textTokenReductionPercent: number;
    totalGenTokenReductionPercent: number;
    searchCallReductionPercent: number;
    realtimeCostSavingsPercent: number;
  };
  groupSummaries: GroundTruthGroupSummary[];
  pairs: GroundTruthValidationPair[];
}

export const GROUND_TRUTH_HEADLINE = {
  capturedAt: "2026-12-08",
  totals: {
    keywordsEvaluated: 30,
    gtFullTextChats: 360,
    codebookProbes: 90,
    gtTextOutputTokens: 471845,
    gtTotalGeneratedTokens: 707161,
    gtWebSearchCalls: 1457,
    gtMeasuredCostUsd: 21.24,
    cbTextOutputTokens: 20843,
    cbTotalGeneratedTokens: 32458,
    cbCachedPrefixTokens: 188938,
    cbWebSearchCalls: 60,
    cbMeasuredCostUsd: 1.77,
    textTokenReductionPercent: 95.6,
    totalGenTokenReductionPercent: 95.4,
    searchCallReductionPercent: 95.9,
    realtimeCostSavingsPercent: 91.7,
  },
  groupSummaries: [
    {
      groupId: "ecommerce_sephora" as const,
      groupName: "E-Commerce (Sephora)",
      brandName: "Sephora",
      targetDomain: "sephora.com",
      gtTargetSov: 8.4,
      v5TargetSov: 11.6,
      v6TargetSov: 9.2,
      biasPp: 0.8,
      maePp: 4.8,
      macroCosinePercent: 94.01,
    },
    {
      groupId: "saas_hubspot" as const,
      groupName: "B2B SaaS (HubSpot)",
      brandName: "HubSpot",
      targetDomain: "hubspot.com",
      gtTargetSov: 25.3,
      v5TargetSov: 23.3,
      v6TargetSov: 23.4,
      biasPp: -1.9,
      maePp: 4.5,
      macroCosinePercent: 99.06,
    },
    {
      groupId: "fintech_stripe" as const,
      groupName: "Fintech (Stripe)",
      brandName: "Stripe",
      targetDomain: "stripe.com",
      gtTargetSov: 31.4,
      v5TargetSov: 27.0,
      v6TargetSov: 31.6,
      biasPp: 0.2,
      maePp: 4.7,
      macroCosinePercent: 98.74,
    },
  ],
};
