/**
 * FullMention Token-Saver — Native TypeScript CLI & CI/Cron Batch Runner (`src/cli/scan.ts`).
 *
 * Orchestrates 1 to 2,500+ grounded `Codebook v6` probes plus optional Stage-2 Full-Chat
 * Context Deep Dives (`--mode hybrid`) using `src/providers/` and `src/core/serializers.ts`.
 */

import fs from "node:fs";
import {
  aggregateProbeResults,
  CHANNELS,
  estimateScanCost,
  selectTopGapRowsForDeepDive,
  serializeBenchmarkCsv,
  serializeBenchmarkJson,
  type AggregatedBenchmark,
  type BuyerAngleId,
  type ChannelId,
  type ProbeResultRow,
} from "../core/index.ts";
import { executeChannelProbe, executeFullChatProbe } from "../providers/index.ts";
import { resolveCliOptions, type CliScanOptions } from "./args.ts";

export { parseKeywordInput, resolveCliOptions, type CliScanMode, type CliScanOptions } from "./args.ts";
export {
  selectTopGapRowsForDeepDive,
  serializeBenchmarkCsv as formatBenchmarkCsv,
} from "../core/index.ts";

export async function runCliScan(opts: CliScanOptions): Promise<AggregatedBenchmark | null> {
  const estimate = estimateScanCost(opts.keywords.length, opts.channels, 5000);
  const fullChatKeywordCount =
    opts.mode === "full-chat"
      ? opts.keywords.length
      : opts.mode === "hybrid"
      ? opts.deepDiveGaps
      : 0;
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

  if (opts.dryRun) return null;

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
      // Ignore incomplete/corrupt prior checkpoint file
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
      serializeBenchmarkJson(agg, opts.brandName, opts.targetDomain)
    );
    if (opts.outCsvPath) {
      fs.writeFileSync(opts.outCsvPath, serializeBenchmarkCsv(agg));
    }
    return agg;
  };

  const runRadarWorker = async () => {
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
          noSearch: opts.noSearch,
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

  await Promise.all(Array.from({ length: opts.concurrency }, () => runRadarWorker()));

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
        if (!row.fullChats?.some((fc) => fc.angle === angle)) {
          deepTasks.push({ row, angle });
        }
      }
    }

    if (deepTasks.length > 0) {
      console.log(
        `[FullMention CLI] Running Stage-2 Full-Chat Context Deep Dives (${deepTasks.length} unconstrained calls)...`
      );
      let deepCursor = 0;
      const runDeepDiveWorker = async () => {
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
        Array.from({ length: Math.min(opts.concurrency, 4) }, () => runDeepDiveWorker())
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
  Boolean(process.argv[1]) &&
  import.meta.url.endsWith(process.argv[1]!.replace(/\\/g, "/"));

if (isMainModule) {
  try {
    const opts = resolveCliOptions(process.argv.slice(2), process.env);
    if (opts) await runCliScan(opts);
  } catch (err) {
    console.error(`[FullMention CLI Error] ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
