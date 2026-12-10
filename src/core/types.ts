/**
 * Canonical Domain Types for the FullMention Token-Saver Engine.
 *
 * Kept 100% runtime-agnostic (zero Cloudflare, Node, or React imports) so `src/core/`
 * can be imported directly into any TypeScript environment.
 */

export type ChannelId = "chatgpt_app" | "gemini_app" | "ai_overviews";
export type ProviderId = "openai" | "gemini";
export type BuyerAngleId = "A1" | "A2" | "A3" | "A4";

export type IntentType =
  | "RETAIL_PRODUCT"
  | "SOFTWARE_DIGITAL"
  | "SERVICE_PROVIDER"
  | "PROBLEM_ADVICE"
  | "INFO_CONCEPT"
  | "UNKNOWN";

/**
 * Universal Single-Letter Entity Roles:
 * - `B`: Brand / Product Maker / SaaS or Fintech Platform
 * - `P`: Provider / Multi-Brand Retailer / Advisory or Service Firm
 * - `M`: Marketplace / Review Portal / Aggregator (G2, Capterra, Amazon, Reddit)
 * - `S`: Source / Editorial Authority / Standards Body (Allure, Gartner, PCI SSC)
 */
export type EntityRole = "B" | "P" | "M" | "S";

export interface ChannelSpec {
  id: ChannelId;
  label: string;
  shortLabel: string;
  provider: ProviderId;
  model: string;
  description: string;
  inputUsdPer1M: number;
  cachedInputUsdPer1M: number;
  outputUsdPer1M: number;
  searchFeeUsdPerCall: number;
  avgInputTokens: number;
  avgCachedTokens: number;
  avgOutputPlusThoughtTokens: number;
  simulatedPromptsPerCall: number;
  naiveOutputTokensPer4Prompts: number;
  naiveCostUsdPer4Prompts: number;
}

export interface CostEstimateBreakdown {
  keywordCount: number;
  channels: ChannelId[];
  totalApiCalls: number;
  totalSimulatedBuyerPrompts: number;
  openaiCalls: number;
  geminiCalls: number;
  geminiFreeSearchesCovered: number;
  geminiBillableSearches: number;
  openaiTokenCostUsd: number;
  openaiSearchCostUsd: number;
  geminiTokenCostUsd: number;
  geminiSearchCostUsd: number;
  totalEstimatedUsd: number;
  estimatedOutputTokens: number;
  naiveOutputTokens: number;
  naiveFullVerboseEquivalentUsd: number;
  tokenSavingsPercent: number;
  costSavingsPercent: number;
}

export interface CodebookEntity {
  id: string;
  name: string;
  domain: string;
  canonicalKey: string;
  role: EntityRole;
}

export interface ScoredEntity {
  canonicalKey: string;
  name: string;
  domain: string;
  role: EntityRole;
  rawScore: number;
  overallSov: number;
  roleGroupSov: number;
  angleAppearances: number;
  bestRank: number;
  isTarget: boolean;
}

export interface ParsedCodebookOutput {
  intent: IntentType;
  codebook: CodebookEntity[];
  angles: Record<string, string[]>;
  entities: ScoredEntity[];
  targetCommercialSov: number;
  targetAuthoritySov: number;
  aggregatorSov: number;
}

export interface CitedSource {
  domain: string;
  url: string;
  title: string;
}

export interface FullChatDeepDive {
  angle: BuyerAngleId;
  buyerPrompt: string;
  responseText: string;
  fanoutQueries: string[];
  citedSources: CitedSource[];
  inputTokens: number;
  outputTokens: number;
  thoughtTokens: number;
  searchCalls: number;
  costUsd: number;
  latencyMs: number;
  capturedAt: string;
}

export interface ProbeResultRow {
  id: string;
  keyword: string;
  cluster: string;
  channel: ChannelId;
  model: string;
  status: "completed" | "failed";
  intent: IntentType;
  rawText: string;
  angles: Record<string, string[]>;
  entities: ScoredEntity[];
  fanoutQueries: string[];
  citedSources: CitedSource[];
  targetCommercialSov: number;
  targetAuthoritySov: number;
  aggregatorSov: number;
  inputTokens: number;
  cachedTokens: number;
  outputTokens: number;
  thoughtTokens: number;
  searchCalls: number;
  costUsd: number;
  latencyMs: number;
  fullChats?: FullChatDeepDive[];
  errorMsg?: string;
}

export interface LeaderboardEntry {
  canonicalKey: string;
  name: string;
  domain: string;
  role: EntityRole;
  sovPercent: number;
  presencePercent: number;
  probeAppearances: number;
  bestRank: number;
  isTarget: boolean;
}

export interface CitationOpportunity {
  domain: string;
  sampleUrl: string;
  totalCitations: number;
  gapCitations: number;
  sampleKeywords: string[];
}

export interface ChannelRollup {
  channelId: ChannelId;
  label: string;
  model: string;
  completedProbes: number;
  commercialSov: number;
  avgOutputTokens: number;
  avgLatencyMs: number;
  costUsd: number;
}

export interface AggregatedBenchmark {
  kpis: {
    commercialSov: number;
    authoritySov: number;
    aggregatorSov: number;
    keywordCoveragePercent: number;
    uniqueKeywords: number;
    completedProbes: number;
    evaluatedBuyerPrompts: number;
    totalInputTokens: number;
    totalCachedTokens: number;
    totalOutputTokens: number;
    totalThoughtTokens: number;
    avgOutputTokensPerProbe: number;
    avgOutputTokensPerPrompt: number;
    actualSpendUsd: number;
    naiveOutputTokens: number;
    naiveSpendUsd: number;
    tokenReductionPercent: number;
    costSavingsPercent: number;
  };
  channelBreakdown: ChannelRollup[];
  commercialLeaderboard: LeaderboardEntry[];
  authorityLeaderboard: LeaderboardEntry[];
  aggregatorLeaderboard: LeaderboardEntry[];
  citationOpportunities: CitationOpportunity[];
  filteredRows: ProbeResultRow[];
}

export interface BenchmarkExportSnapshot {
  exportedAt: string;
  targetBrand: string;
  targetDomain: string;
  kpis: AggregatedBenchmark["kpis"];
  commercialLeaderboard: LeaderboardEntry[];
  citationOpportunities: CitationOpportunity[];
  rows: ProbeResultRow[];
}
