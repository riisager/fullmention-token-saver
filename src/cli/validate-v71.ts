/**
 * Incremental Held-Out Benchmark for Codebook v7.1 (Short-Head vs. Long-Tail Adaptive + Mandatory Grounding).
 *
 * Reuses the already-captured 240 Ground-Truth Full-Chat runs in `public/heldout-v7-validation.json`
 * and runs ONLY Codebook v7.1 (N=3) across all 20 cells (10 chatgpt_app + 10 gemini_app).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  RANK_DECAY,
  UNIVERSAL_GROUNDED_CODEBOOK_V71_PROMPT,
  type ChannelId,
} from "../core/index.ts";
import { runOpenAiCodebookProbe } from "../providers/openai.ts";
import { runGeminiCodebookProbe } from "../providers/gemini.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const DATA_PATH = path.join(ROOT, "public/heldout-v7-validation.json");

function loadDevVars(): Record<string, string> {
  const out: Record<string, string> = {};
  const file = path.join(ROOT, ".dev.vars");
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (m?.[1] && m[2]) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return out;
}

function scoreParsedAngles(
  angles: Record<string, string[]>
): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const list of Object.values(angles)) {
    list.forEach((domain, idx) => {
      if (!domain) return;
      const w = RANK_DECAY[idx] ?? 0.25;
      scores[domain] = (scores[domain] ?? 0) + w;
    });
  }
  return scores;
}

function targetSovPct(scores: Record<string, number>, targetDomain: string): number {
  const tot = Object.values(scores).reduce((a, b) => a + b, 0);
  if (tot <= 0) return 0;
  return (100 * (scores[targetDomain] ?? 0)) / tot;
}

async function runSingleV71(
  cell: any,
  runIndex: number,
  openaiKey: string,
  geminiKey: string
) {
  const channelId = cell.channel as ChannelId;
  const input = {
    channelId,
    keyword: cell.keyword,
    country: "United States",
    language: "English",
    targetDomain: cell.targetDomain,
    brandName: cell.brandName,
    ownedAliases: [cell.targetDomain],
    apiKey: channelId === "chatgpt_app" ? openaiKey : geminiKey,
    isGeminiSearchFree: false,
    systemPromptOverride: UNIVERSAL_GROUNDED_CODEBOOK_V71_PROMPT,
    cacheKeyVersion: "v7.1",
    temperatureOverride: 0.25,
  };

  const out =
    channelId === "chatgpt_app"
      ? await runOpenAiCodebookProbe(input)
      : await runGeminiCodebookProbe(input);

  const weightedScores = scoreParsedAngles(out.parsed.angles);
  return {
    runIndex,
    version: "v7.1",
    rawText: out.rawText,
    outputTokens: out.outputTokens,
    thoughtTokens: out.thoughtTokens,
    cachedTokens: out.cachedTokens,
    searchCalls: out.searchCalls,
    costUsd: out.costUsd,
    entityCount: Object.keys(out.parsed.codebook ?? {}).length,
    weightedScores,
    targetSovPct: targetSovPct(weightedScores, cell.targetDomain),
  };
}

async function main() {
  const env = { ...loadDevVars(), ...process.env };
  const openaiKey = env.OPENAI_API_KEY || "";
  const geminiKey = env.GEMINI_API_KEY || "";
  if (!openaiKey || !geminiKey) {
    throw new Error("Missing OPENAI_API_KEY or GEMINI_API_KEY in .dev.vars");
  }

  const data = JSON.parse(fs.readFileSync(DATA_PATH, "utf8"));
  const cells = data.cells as any[];
  const runsPerArm = data.runsPerArm ?? 3;

  console.log(`Loaded ${cells.length} held-out cells. Running Codebook v7.1 (N=${runsPerArm})...`);

  // Smoke-check first Gemini cell to verify live google_search triggers
  const firstGem = cells.find((c) => c.channel === "gemini_app");
  if (firstGem) {
    const smoke = await runSingleV71(firstGem, 0, openaiKey, geminiKey);
    console.log(
      `[Gemini smoke-check] "${firstGem.keyword}" -> searchCalls=${smoke.searchCalls}, entities=${smoke.entityCount}, outTok=${smoke.outputTokens}, target=${smoke.targetSovPct.toFixed(1)}%`
    );
    firstGem.v71Runs = [smoke];
  }

  // Run remaining tasks with bounded concurrency
  const jobs: Array<() => Promise<void>> = [];
  for (const cell of cells) {
    if (!Array.isArray(cell.v71Runs)) cell.v71Runs = [];
    for (let r = cell.v71Runs.length; r < runsPerArm; r++) {
      jobs.push(async () => {
        const res = await runSingleV71(cell, r, openaiKey, geminiKey);
        cell.v71Runs.push(res);
        console.log(
          `  [${cell.channel}] r${r + 1}/${runsPerArm} "${cell.keyword}" -> searches=${res.searchCalls} ent=${res.entityCount} outTok=${res.outputTokens} target=${res.targetSovPct.toFixed(1)}%`
        );
      });
    }
  }

  const CONCURRENCY = 6;
  let idx = 0;
  async function worker() {
    while (idx < jobs.length) {
      const myIdx = idx++;
      const fn = jobs[myIdx];
      if (fn) await fn();
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  for (const cell of cells) {
    cell.v71Runs.sort((a: any, b: any) => a.runIndex - b.runIndex);
  }

  data.v71CapturedAt = new Date().toISOString();
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
  console.log(`Saved v7.1 results into ${DATA_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
