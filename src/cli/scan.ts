/**
 * FullMention Token-Saver — Native TypeScript CLI & CI/Cron Batch Scanner.
 *
 * Runs 1 to 2,500+ grounded keywords directly from your terminal or a scheduled
 * GitHub Action using `OPENAI_API_KEY` and/or `GEMINI_API_KEY` from your environment
 * (or local `.dev.vars`), writing the exact same JSON/CSV schema exported by the Web UI.
 *
 * Usage examples:
 *   npm run scan -- --brand "Stripe" --domain "stripe.com" --keywords keywords.txt --out stripe.json
 *   npm run scan -- --preset fintech_stripe --dry-run
 */

import fs from "node:fs";
import { parseArgs } from "node:util";
import {
  BENCHMARK_PRESETS,
  getPresetKeywordsWithClusters,
  type BenchmarkPresetId,
} from "../benchmarks/index.ts";
import {
  aggregateProbeResults,
  ALL_BUYER_ANGLES,
  ALL_CHANNEL_IDS,
  CHANNELS,
  estimateScanCost,
  type AggregatedBenchmark,
  type BuyerAngleId,
  type ChannelId,
  type ProbeResultRow,
} from "../core/index.ts";
import { executeChannelProbe, executeFullChatProbe } from "../worker/providers.ts";

export type CliScanMode = "codebook" | "hybrid" | "full-chat";

export interface CliScanOptions {
  brandName: string;
  targetDomain: string;
  ownedAliases: string[];
  country: string;
  language: string;
  channels: ChannelId[];
  keywords: Array<{ keyword: string; cluster: string }>;
  mode: CliScanMode;
  deepDiveGaps: number;
  angles: BuyerAngleId[];
  concurrency: number;
  outJsonPath: string;
  outCsvPath?: string;
  dryRun: boolean;
  openaiKey: string;
  geminiKey: string;
}

function loadLocalDevVars(): Record<string, string> {
  const vars: Record<string, string> = {};
  if (!fs.existsSync(".dev.vars")) return vars;
  const lines = fs.readFileSync(".dev.vars", "utf-8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line
      .slice(eq + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    if (key && val) vars[key] = val;
  }
  return vars;
}

export function parseKeywordInput(input: string): Array<{ keyword: string; cluster: string }> {
  const rawText = fs.existsSync(input)
    ? fs.readFileSync(input, "utf-8")
    : input.split(",").join("\n");

  const seen = new Set<string>();
  const out: Array<{ keyword: string; cluster: string }> = [];
  for (const rawLine of rawText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const [kwPart, clusterPart] = line.split("|");
    const kw = (kwPart ?? "").trim();
    if (!kw) continue;
    const key = kw.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      keyword: kw,
      cluster: (clusterPart ?? "").trim() || "CLI Batch",
    });
  }
  return out;
}

export function formatBenchmarkCsv(aggregated: AggregatedBenchmark): string {
  const header = [
    "keyword",
    "cluster",
    "channel",
    "model",
    "intent",
    "target_commercial_sov_pct",
    "aggregator_sov_pct",
    "input_tokens",
    "cached_tokens",
    "output_tokens",
    "thought_tokens",
    "cost_usd",
    "top_entities",
    "cited_domains",
  ].join(",");

  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const lines = aggregated.filteredRows.map((r) => {
    const topEnts = r.entities
      .slice(0, 5)
      .map((e) => `${e.name} (${e.overallSov}%)`)
      .join("; ");
    const cites = r.citedSources.map((c) => c.domain).join("; ");
    return [
      esc(r.keyword),
      esc(r.cluster),
      r.channel,
      r.model,
      r.intent,
      r.targetCommercialSov,
      r.aggregatorSov,
      r.inputTokens,
      r.cachedTokens,
      r.outputTokens,
      r.thoughtTokens,
      r.costUsd,
      esc(topEnts),
      esc(cites),
    ].join(",");
  });

  return [header, ...lines].join("\n");
}

function printHelp(): void {
  console.log(`
FullMention Token-Saver CLI (MIT Open-Source)

Usage:
  npm run scan -- --brand "Stripe" --domain "stripe.com" --keywords keywords.txt --out stripe-sov.json
  npm run scan -- --brand "Stripe" --domain "stripe.com" --keywords keywords.txt --mode hybrid --deep-dive-gaps 15 --out stripe-hybrid.json
  npm run scan -- --preset fintech_stripe --dry-run

Flags:
  --brand <name>           Target brand name (e.g. "Stripe")
  --domain <domain>        Target root domain (e.g. "stripe.com")
  --aliases <a,b>          Optional comma-separated sub-brands
  --preset <id>            Load 100-kw catalog: ecommerce_sephora | saas_hubspot | fintech_stripe
  --keywords <file|csv>    Path to newline-separated keywords file (keyword | cluster) or comma list
  --mode <mode>            codebook (default) | hybrid (Codebook radar + full-chat gaps) | full-chat
  --deep-dive-gaps <N>     Auto-run full-chat deep dives on top N low-SoV gap keywords (default: 10 in hybrid)
  --angles <A1,A2,...>     Buyer angles for full-chat deep dives (default: A1)
  --channels <ids>         Comma-separated: chatgpt_app,gemini_app,ai_overviews
  --country <name>         Target market (default: "United States")
  --language <name>        Target language (default: "English")
  --concurrency <1..12>    Parallel grounded requests (default: 6)
  --out <path.json>        JSON output path with incremental checkpointing (default: fullmention-results.json)
  --csv <path.csv>         Optional CSV export path
  --dry-run                Print token & cost estimate without calling LLM APIs
  --help                   Show this help message

Environment variables (or .dev.vars):
  OPENAI_API_KEY         Required when chatgpt_app is enabled
  GEMINI_API_KEY         Required when gemini_app or ai_overviews is enabled
`);
}

export function resolveCliOptions(argv: string[], env: NodeJS.ProcessEnv): CliScanOptions | null {
  const { values } = parseArgs({
    args: argv,
    options: {
      brand: { type: "string" },
      domain: { type: "string" },
      aliases: { type: "string" },
      preset: { type: "string" },
      keywords: { type: "string" },
      mode: { type: "string" },
      "deep-dive-gaps": { type: "string" },
      angles: { type: "string" },
      channels: { type: "string" },
      country: { type: "string" },
      language: { type: "string" },
      concurrency: { type: "string" },
      out: { type: "string" },
      csv: { type: "string" },
      "dry-run": { type: "boolean", default: false },
      help: { type: "boolean", default: false },
    },
    allowPositionals: false,
  });

  if (values.help) {
    printHelp();
    return null;
  }

  const devVars = loadLocalDevVars();
  const openaiKey = (env.OPENAI_API_KEY || devVars.OPENAI_API_KEY || "").trim();
  const geminiKey = (env.GEMINI_API_KEY || devVars.GEMINI_API_KEY || "").trim();

  const presetSpec = values.preset
    ? BENCHMARK_PRESETS.find((p) => p.id === (values.preset as BenchmarkPresetId))
    : undefined;

  if (values.preset && !presetSpec) {
    throw new Error(
      `Unknown --preset "${values.preset}". Expected ecommerce_sephora, saas_hubspot, or fintech_stripe.`
    );
  }

  const brandName = (values.brand ?? presetSpec?.brandName ?? "").trim();
  const targetDomain = (values.domain ?? presetSpec?.targetDomain ?? "").trim();
  const ownedAliases = values.aliases
    ? values.aliases
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : presetSpec?.ownedAliases ?? [];

  const keywords = values.keywords
    ? parseKeywordInput(values.keywords)
    : presetSpec
    ? getPresetKeywordsWithClusters(presetSpec.id)
    : [];

  if (!brandName || !targetDomain || keywords.length === 0) {
    throw new Error(
      "Missing required inputs: provide (--brand, --domain, and --keywords) or --preset <id>. Pass --help for examples."
    );
  }

  let channels: ChannelId[];
  if (values.channels) {
    channels = values.channels
      .split(",")
      .map((s) => s.trim() as ChannelId)
      .filter((ch): ch is ChannelId => ch in CHANNELS);
  } else if (values["dry-run"]) {
    channels = [...ALL_CHANNEL_IDS];
  } else {
    channels = ALL_CHANNEL_IDS.filter((ch) =>
      CHANNELS[ch].provider === "openai" ? Boolean(openaiKey) : Boolean(geminiKey)
    );
    if (channels.length === 0) channels = [...ALL_CHANNEL_IDS];
  }

  const rawMode = (values.mode ?? "").trim().toLowerCase();
  const explicitGapCount = values["deep-dive-gaps"] !== undefined ? Number(values["deep-dive-gaps"]) : undefined;
  const mode: CliScanMode =
    rawMode === "full-chat"
      ? "full-chat"
      : rawMode === "hybrid" || (explicitGapCount !== undefined && explicitGapCount > 0)
      ? "hybrid"
      : "codebook";

  if (rawMode && rawMode !== "codebook" && rawMode !== "hybrid" && rawMode !== "full-chat") {
    throw new Error(`Invalid --mode "${values.mode}". Expected codebook, hybrid, or full-chat.`);
  }

  const deepDiveGaps =
    mode === "full-chat"
      ? keywords.length
      : mode === "hybrid"
      ? Math.max(1, Math.min(keywords.length, explicitGapCount ?? 10))
      : 0;

  const parsedAngles = values.angles
    ? values.angles
        .split(",")
        .map((a) => a.trim().toUpperCase() as BuyerAngleId)
        .filter((a): a is BuyerAngleId => ALL_BUYER_ANGLES.includes(a))
    : (["A1"] as BuyerAngleId[]);
  const angles: BuyerAngleId[] = parsedAngles.length > 0 ? parsedAngles : ["A1"];

  return {
    brandName,
    targetDomain,
    ownedAliases,
    country: (values.country ?? presetSpec?.country ?? "United States").trim(),
    language: (values.language ?? presetSpec?.language ?? "English").trim(),
    channels,
    keywords,
    mode,
    deepDiveGaps,
    angles,
    concurrency: Math.max(1, Math.min(12, Number(values.concurrency ?? 6))),
    outJsonPath: (values.out ?? "fullmention-results.json").trim(),
    outCsvPath: values.csv?.trim(),
    dryRun: Boolean(values["dry-run"]),
    openaiKey,
    geminiKey,
  };
}

export function selectTopGapRowsForDeepDive(
  rows: ProbeResultRow[],
  maxKeywords: number,
  channels: ChannelId[]
): ProbeResultRow[] {
  if (maxKeywords <= 0) return [];
  const byKeyword = new Map<string, { avgSov: number; rows: ProbeResultRow[] }>();
  for (const r of rows) {
    if (r.status !== "completed" || !channels.includes(r.channel)) continue;
    const k = r.keyword.toLowerCase();
    const cur = byKeyword.get(k) ?? { avgSov: 0, rows: [] };
    cur.rows.push(r);
    byKeyword.set(k, cur);
  }
  const rankedKeywords = Array.from(byKeyword.values())
    .map((entry) => ({
      rows: entry.rows,
      avgSov: entry.rows.reduce((sum, x) => sum + x.targetCommercialSov, 0) / entry.rows.length,
      competitorCount: entry.rows.reduce((sum, x) => sum + x.entities.length, 0),
    }))
    .sort((a, b) => a.avgSov - b.avgSov || b.competitorCount - a.competitorCount)
    .slice(0, maxKeywords);

  return rankedKeywords.flatMap((entry) => entry.rows);
}

export async function runCliScan(opts: CliScanOptions): Promise<AggregatedBenchmark | null> {
  const estimate = estimateScanCost(opts.keywords.length, opts.channels, 5000);
  const fullChatKeywordCount =
    opts.mode === "full-chat" ? opts.keywords.length : opts.mode === "hybrid" ? opts.deepDiveGaps : 0;
  const fullChatCalls = fullChatKeywordCount * opts.channels.length * opts.angles.length;
  const approxFullChatUsd = Number((fullChatCalls * 0.058).toFixed(2));

  console.log(
    `[FullMention CLI] Mode: ${opts.mode} | Target: ${opts.brandName} (${opts.targetDomain}) | ${opts.keywords.length} keywords x ${opts.channels.length} surfaces = ${estimate.totalSimulatedBuyerPrompts} buyer prompts`
  );
  console.log(
    `[FullMention CLI] Estimated radar spend: $${estimate.totalEstimatedUsd.toFixed(2)} (vs ~$${estimate.naiveFullVerboseEquivalentUsd} traditional, -${estimate.tokenSavingsPercent}% output tokens)` +
      (fullChatCalls > 0
        ? ` + ~$${approxFullChatUsd.toFixed(2)} for ${fullChatCalls} full-chat deep dive calls (${fullChatKeywordCount} kws x ${opts.angles.join(",")})`
        : "")
  );

  if (opts.dryRun) {
    return null;
  }

  if (opts.channels.includes("chatgpt_app") && !opts.openaiKey) {
    throw new Error("Missing OPENAI_API_KEY environment variable for chatgpt_app.");
  }
  if (
    (opts.channels.includes("gemini_app") || opts.channels.includes("ai_overviews")) &&
    !opts.geminiKey
  ) {
    throw new Error("Missing GEMINI_API_KEY environment variable for Gemini channels.");
  }

  const completedMap = new Map<string, ProbeResultRow>();
  if (fs.existsSync(opts.outJsonPath)) {
    try {
      const existing = JSON.parse(fs.readFileSync(opts.outJsonPath, "utf-8")) as {
        targetDomain?: string;
        rows?: ProbeResultRow[];
      };
      if (existing.targetDomain === opts.targetDomain && Array.isArray(existing.rows)) {
        for (const r of existing.rows) {
          if (r.status === "completed") completedMap.set(r.id, r);
        }
      }
    } catch {
      // Ignore corrupt prior file
    }
  }

  const tasks: Array<{ keyword: string; cluster: string; channelId: ChannelId }> = [];
  for (const kw of opts.keywords) {
    for (const chId of opts.channels) {
      const id = `${chId}:${kw.keyword.toLowerCase()}`;
      if (!completedMap.has(id)) {
        tasks.push({ keyword: kw.keyword, cluster: kw.cluster, channelId: chId });
      }
    }
  }

  let cursor = 0;
  let geminiIndex = 0;
  let finishedSinceSave = 0;
  const totalCalls = opts.keywords.length * opts.channels.length;

  const saveCheckpoint = (): AggregatedBenchmark => {
    const allRows = Array.from(completedMap.values());
    const agg = aggregateProbeResults(allRows, opts.targetDomain, "all", "all");
    fs.writeFileSync(
      opts.outJsonPath,
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          targetBrand: opts.brandName,
          targetDomain: opts.targetDomain,
          kpis: agg.kpis,
          commercialLeaderboard: agg.commercialLeaderboard.slice(0, 25),
          citationOpportunities: agg.citationOpportunities,
          rows: agg.filteredRows,
        },
        null,
        2
      )
    );
    if (opts.outCsvPath) {
      fs.writeFileSync(opts.outCsvPath, formatBenchmarkCsv(agg));
    }
    return agg;
  };

  const worker = async () => {
    while (true) {
      const idx = cursor++;
      if (idx >= tasks.length) break;
      const task = tasks[idx]!;
      const spec = CHANNELS[task.channelId];
      const apiKey = spec.provider === "openai" ? opts.openaiKey : opts.geminiKey;
      const isGeminiSearchFree = spec.provider === "gemini" ? ++geminiIndex <= 5000 : false;
      const id = `${task.channelId}:${task.keyword.toLowerCase()}`;

      try {
        const out = await executeChannelProbe({
          keyword: task.keyword,
          country: opts.country,
          language: opts.language,
          channelId: task.channelId,
          apiKey,
          targetDomain: opts.targetDomain,
          brandName: opts.brandName,
          ownedAliases: opts.ownedAliases,
          isGeminiSearchFree,
        });

        completedMap.set(id, {
          id,
          keyword: task.keyword,
          cluster: task.cluster,
          channel: task.channelId,
          model: spec.model,
          status: "completed",
          intent: out.parsed.intent,
          rawText: out.rawText,
          angles: out.parsed.angles,
          entities: out.parsed.entities,
          fanoutQueries: out.fanoutQueries,
          citedSources: out.citedSources,
          targetCommercialSov: out.parsed.targetCommercialSov,
          targetAuthoritySov: out.parsed.targetAuthoritySov,
          aggregatorSov: out.parsed.aggregatorSov,
          inputTokens: out.inputTokens,
          cachedTokens: out.cachedTokens,
          outputTokens: out.outputTokens,
          thoughtTokens: out.thoughtTokens,
          searchCalls: out.searchCalls,
          costUsd: out.costUsd,
          latencyMs: out.latencyMs,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[FullMention CLI] Failed ${id}: ${msg}`);
      }

      finishedSinceSave++;
      if (finishedSinceSave >= 5) {
        finishedSinceSave = 0;
        saveCheckpoint();
        console.log(`[FullMention CLI] Progress: ${completedMap.size}/${totalCalls} completed`);
      }
    }
  };

  await Promise.all(Array.from({ length: opts.concurrency }, () => worker()));

  if (opts.mode === "hybrid" || opts.mode === "full-chat") {
    const targetRows =
      opts.mode === "full-chat"
        ? Array.from(completedMap.values()).filter((r) => r.status === "completed")
        : selectTopGapRowsForDeepDive(
            Array.from(completedMap.values()),
            opts.deepDiveGaps,
            opts.channels
          );

    const deepTasks: Array<{ row: ProbeResultRow; angle: BuyerAngleId }> = [];
    for (const row of targetRows) {
      for (const angle of opts.angles) {
        const alreadyHasAngle = row.fullChats?.some((fc) => fc.angle === angle);
        if (!alreadyHasAngle) {
          deepTasks.push({ row, angle });
        }
      }
    }

    if (deepTasks.length > 0) {
      console.log(
        `[FullMention CLI] Running Stage-2 Full-Chat Context Deep Dives (${deepTasks.length} unconstrained calls)...`
      );
      let deepCursor = 0;
      const deepWorker = async () => {
        while (true) {
          const idx = deepCursor++;
          if (idx >= deepTasks.length) break;
          const item = deepTasks[idx]!;
          const spec = CHANNELS[item.row.channel];
          const apiKey = spec.provider === "openai" ? opts.openaiKey : opts.geminiKey;
          const isGeminiSearchFree = spec.provider === "gemini" ? ++geminiIndex <= 5000 : false;
          try {
            const chat = await executeFullChatProbe({
              keyword: item.row.keyword,
              intent: item.row.intent,
              angle: item.angle,
              country: opts.country,
              language: opts.language,
              channelId: item.row.channel,
              apiKey,
              isGeminiSearchFree,
            });
            const latestRow = completedMap.get(item.row.id) ?? item.row;
            const nextChats = [
              ...(latestRow.fullChats ?? []).filter((c) => c.angle !== item.angle),
              chat,
            ];
            completedMap.set(item.row.id, { ...latestRow, fullChats: nextChats });
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            console.error(`[FullMention CLI] Full-chat failed ${item.row.id} (${item.angle}): ${msg}`);
          }
        }
      };
      await Promise.all(
        Array.from({ length: Math.min(opts.concurrency, 4) }, () => deepWorker())
      );
    }
  }

  const finalAgg = saveCheckpoint();
  const totalFullChats = Array.from(completedMap.values()).reduce(
    (sum, r) => sum + (r.fullChats?.length ?? 0),
    0
  );
  console.log(
    `[FullMention CLI] Done! Commercial SoV: ${finalAgg.kpis.commercialSov}% | Avg ${finalAgg.kpis.avgOutputTokensPerPrompt} tok/prompt | Full-Chat Deep Dives: ${totalFullChats} | Radar Spend: $${finalAgg.kpis.actualSpendUsd} -> Saved to ${opts.outJsonPath}`
  );
  return finalAgg;
}

const isMainModule =
  typeof process !== "undefined" &&
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"));

if (isMainModule) {
  try {
    const opts = resolveCliOptions(process.argv.slice(2), process.env);
    if (opts) {
      await runCliScan(opts);
    }
  } catch (err) {
    console.error(`[FullMention CLI Error] ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
