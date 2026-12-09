/**
 * Client & Server Shared Benchmark Aggregator.
 *
 * Aggregates any array of ProbeResultRows (e.g., 300 rows from a 100-keyword x 3-surface preset
 * OR 3,000 live streaming rows from a 1,000-keyword BYOK run in IndexedDB) into real-time
 * Share of Voice leaderboards, Token-Savings Benchmarks, and 0-token Grounding Citation Gaps.
 */

import { CHANNELS, type ChannelId } from "./channels.ts";
import { cleanDomain, type EntityRole, type IntentType, type ScoredEntity } from "./parser.ts";

export interface CitedSource {
  domain: string;
  url: string;
  title: string;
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

export function aggregateProbeResults(
  allRows: ProbeResultRow[],
  targetDomain: string,
  channelFilter: ChannelId | "all" = "all",
  clusterFilter: string = "all"
): AggregatedBenchmark {
  const completedAll = allRows.filter((r) => r.status === "completed");
  const filteredRows = allRows.filter((r) => {
    if (channelFilter !== "all" && r.channel !== channelFilter) return false;
    if (clusterFilter !== "all" && r.cluster !== clusterFilter) return false;
    return true;
  });
  const rows = filteredRows.filter((r) => r.status === "completed");

  const uniqueKeywordsSet = new Set(rows.map((r) => r.keyword.toLowerCase()));
  const coveredKeywordsSet = new Set<string>();

  let sumCommercialSov = 0;
  let sumAuthoritySov = 0;
  let sumAggregatorSov = 0;
  let totalInputTokens = 0;
  let totalCachedTokens = 0;
  let totalOutputTokens = 0;
  let totalThoughtTokens = 0;
  let actualSpendUsd = 0;
  let naiveOutputTokens = 0;
  let naiveSpendUsd = 0;

  const entityAgg = new Map<
    string,
    {
      name: string;
      domain: string;
      role: EntityRole;
      rawScoreSum: number;
      probeCount: number;
      bestRank: number;
      isTarget: boolean;
    }
  >();

  let totalCommercialRawScore = 0;
  let totalAuthorityRawScore = 0;
  let totalAggregatorRawScore = 0;

  const cleanTargetDom = cleanDomain(targetDomain);
  const citationMap = new Map<
    string,
    {
      domain: string;
      sampleUrl: string;
      totalCitations: number;
      gapCitations: number;
      keywords: Set<string>;
    }
  >();

  for (const row of rows) {
    const spec = CHANNELS[row.channel];
    sumCommercialSov += row.targetCommercialSov;
    sumAuthoritySov += row.targetAuthoritySov;
    sumAggregatorSov += row.aggregatorSov;

    totalInputTokens += row.inputTokens;
    totalCachedTokens += row.cachedTokens;
    totalOutputTokens += row.outputTokens;
    totalThoughtTokens += row.thoughtTokens;
    actualSpendUsd += row.costUsd;

    naiveOutputTokens += spec?.naiveOutputTokensPer4Prompts ?? 3400;
    naiveSpendUsd += spec?.naiveCostUsdPer4Prompts ?? 0.35;

    if (row.targetCommercialSov > 0 || row.targetAuthoritySov > 0) {
      coveredKeywordsSet.add(row.keyword.toLowerCase());
    }

    for (const ent of row.entities) {
      if (ent.role === "B" || ent.role === "P") totalCommercialRawScore += ent.rawScore;
      else if (ent.role === "S") totalAuthorityRawScore += ent.rawScore;
      else if (ent.role === "M") totalAggregatorRawScore += ent.rawScore;

      const prev = entityAgg.get(ent.canonicalKey);
      if (!prev) {
        entityAgg.set(ent.canonicalKey, {
          name: ent.name,
          domain: ent.domain,
          role: ent.role,
          rawScoreSum: ent.rawScore,
          probeCount: 1,
          bestRank: ent.bestRank,
          isTarget: ent.isTarget,
        });
      } else {
        prev.rawScoreSum += ent.rawScore;
        prev.probeCount += 1;
        if (ent.bestRank < prev.bestRank) prev.bestRank = ent.bestRank;
        if (ent.isTarget) prev.isTarget = true;
      }
    }

    const targetAbsent = row.targetCommercialSov === 0 && row.targetAuthoritySov === 0;
    for (const src of row.citedSources) {
      const dom = cleanDomain(src.domain || src.url);
      if (!dom) continue;
      if (cleanTargetDom && (dom === cleanTargetDom || dom.endsWith(`.${cleanTargetDom}`))) {
        continue;
      }
      const existing = citationMap.get(dom);
      if (!existing) {
        citationMap.set(dom, {
          domain: dom,
          sampleUrl: src.url,
          totalCitations: 1,
          gapCitations: targetAbsent ? 1 : 0,
          keywords: new Set([row.keyword]),
        });
      } else {
        existing.totalCitations += 1;
        if (targetAbsent) existing.gapCitations += 1;
        if (existing.keywords.size < 4) existing.keywords.add(row.keyword);
      }
    }
  }

  const probeDenom = Math.max(1, rows.length);
  const commercialLeaderboard: LeaderboardEntry[] = [];
  const authorityLeaderboard: LeaderboardEntry[] = [];
  const aggregatorLeaderboard: LeaderboardEntry[] = [];

  for (const [cKey, item] of entityAgg.entries()) {
    const presencePercent = Number(((item.probeCount / probeDenom) * 100).toFixed(1));
    if (item.role === "B" || item.role === "P") {
      commercialLeaderboard.push({
        canonicalKey: cKey,
        name: item.name,
        domain: item.domain,
        role: item.role,
        sovPercent:
          totalCommercialRawScore > 0
            ? Number(((item.rawScoreSum / totalCommercialRawScore) * 100).toFixed(1))
            : 0,
        presencePercent,
        probeAppearances: item.probeCount,
        bestRank: item.bestRank,
        isTarget: item.isTarget,
      });
    } else if (item.role === "S") {
      authorityLeaderboard.push({
        canonicalKey: cKey,
        name: item.name,
        domain: item.domain,
        role: item.role,
        sovPercent:
          totalAuthorityRawScore > 0
            ? Number(((item.rawScoreSum / totalAuthorityRawScore) * 100).toFixed(1))
            : 0,
        presencePercent,
        probeAppearances: item.probeCount,
        bestRank: item.bestRank,
        isTarget: item.isTarget,
      });
    } else {
      aggregatorLeaderboard.push({
        canonicalKey: cKey,
        name: item.name,
        domain: item.domain,
        role: item.role,
        sovPercent:
          totalAggregatorRawScore > 0
            ? Number(((item.rawScoreSum / totalAggregatorRawScore) * 100).toFixed(1))
            : 0,
        presencePercent,
        probeAppearances: item.probeCount,
        bestRank: item.bestRank,
        isTarget: item.isTarget,
      });
    }
  }

  commercialLeaderboard.sort((a, b) => b.sovPercent - a.sovPercent || b.presencePercent - a.presencePercent);
  authorityLeaderboard.sort((a, b) => b.sovPercent - a.sovPercent);
  aggregatorLeaderboard.sort((a, b) => b.sovPercent - a.sovPercent);

  const citationOpportunities: CitationOpportunity[] = Array.from(citationMap.values())
    .sort((a, b) => b.totalCitations - a.totalCitations || b.gapCitations - a.gapCitations)
    .slice(0, 20)
    .map((c) => ({
      domain: c.domain,
      sampleUrl: c.sampleUrl,
      totalCitations: c.totalCitations,
      gapCitations: c.gapCitations,
      sampleKeywords: Array.from(c.keywords),
    }));

  // Per-channel rollup (filtered by clusterFilter if set, across all 3 channels)
  const channelIds: ChannelId[] = ["chatgpt_app", "gemini_app", "ai_overviews"];
  const channelBreakdown: ChannelRollup[] = channelIds.map((chId) => {
    const chRows = completedAll.filter(
      (r) => r.channel === chId && (clusterFilter === "all" || r.cluster === clusterFilter)
    );
    const spec = CHANNELS[chId];
    const count = chRows.length;
    const avgSov =
      count > 0 ? chRows.reduce((acc, r) => acc + r.targetCommercialSov, 0) / count : 0;
    const avgOut =
      count > 0
        ? Math.round(chRows.reduce((acc, r) => acc + r.outputTokens + r.thoughtTokens, 0) / count)
        : 0;
    const avgLat =
      count > 0 ? Math.round(chRows.reduce((acc, r) => acc + r.latencyMs, 0) / count) : 0;
    const cost = chRows.reduce((acc, r) => acc + r.costUsd, 0);

    return {
      channelId: chId,
      label: spec.label,
      model: spec.model,
      completedProbes: count,
      commercialSov: Number(avgSov.toFixed(1)),
      avgOutputTokens: avgOut,
      avgLatencyMs: avgLat,
      costUsd: Number(cost.toFixed(4)),
    };
  });

  const combinedOutAndThought = totalOutputTokens + totalThoughtTokens;
  const tokenReductionPercent =
    naiveOutputTokens > 0
      ? Number(
          Math.max(0, ((naiveOutputTokens - combinedOutAndThought) / naiveOutputTokens) * 100).toFixed(1)
        )
      : 0;

  const costSavingsPercent =
    naiveSpendUsd > 0
      ? Number(Math.max(0, ((naiveSpendUsd - actualSpendUsd) / naiveSpendUsd) * 100).toFixed(1))
      : 0;

  return {
    kpis: {
      commercialSov: rows.length > 0 ? Number((sumCommercialSov / rows.length).toFixed(1)) : 0,
      authoritySov: rows.length > 0 ? Number((sumAuthoritySov / rows.length).toFixed(1)) : 0,
      aggregatorSov: rows.length > 0 ? Number((sumAggregatorSov / rows.length).toFixed(1)) : 0,
      keywordCoveragePercent:
        uniqueKeywordsSet.size > 0
          ? Math.round((coveredKeywordsSet.size / uniqueKeywordsSet.size) * 100)
          : 0,
      uniqueKeywords: uniqueKeywordsSet.size,
      completedProbes: rows.length,
      evaluatedBuyerPrompts: rows.length * 4,
      totalInputTokens,
      totalCachedTokens,
      totalOutputTokens,
      totalThoughtTokens,
      avgOutputTokensPerProbe:
        rows.length > 0 ? Math.round(totalOutputTokens / rows.length) : 0,
      avgOutputTokensPerPrompt:
        rows.length > 0 ? Math.round(totalOutputTokens / (rows.length * 4)) : 0,
      actualSpendUsd: Number(actualSpendUsd.toFixed(4)),
      naiveOutputTokens,
      naiveSpendUsd: Number(naiveSpendUsd.toFixed(2)),
      tokenReductionPercent,
      costSavingsPercent,
    },
    channelBreakdown,
    commercialLeaderboard,
    authorityLeaderboard,
    aggregatorLeaderboard,
    citationOpportunities,
    filteredRows,
  };
}
