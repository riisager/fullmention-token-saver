/**
 * Parametric ("Brain-Only", 0 Web Searches) vs. Grounded Codebook Benchmark.
 *
 * Measures how much AI visibility comes from pure LLM parametric memory (training-data brand
 * authority, ~$1.80-$2.50 / 1,000 keywords with 0 search tool calls) vs. live web grounding
 * (SEO/RAG lift), scored head-to-head against the 240 live grounded Full-Chat runs in
 * `public/heldout-v7-validation.json`.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  parseUniversalCodebookResponse,
  RANK_DECAY,
  UNIVERSAL_GROUNDED_CODEBOOK_V6_PROMPT,
  type ChannelId,
} from "../core/index.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const IN_PATH = path.join(ROOT, "public/heldout-v7-validation.json");
const OUT_PATH = path.join(ROOT, "public/parametric-vs-grounded-20.json");

// Strictly held-out parametric equivalent of v6 (same wire format, 0 web search tools attached)
const PARAMETRIC_V6_PROMPT = UNIVERSAL_GROUNDED_CODEBOOK_V6_PROMPT.replace(
  /1\. Perform live web search grounding naturally[\s\S]*?2\. NEVER recommend/,
  "1. Answer purely from your internal model knowledge (no live web search tool is attached) reflecting which real brands, platforms, retailers, and authorities an AI assistant naturally recalls and recommends for the target Country and Language.\n2. NEVER recommend"
);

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

function toSov(scores: Record<string, number>): Record<string, number> {
  const tot = Object.values(scores).reduce((a, b) => a + b, 0);
  if (tot <= 0) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(scores)) out[k] = (100 * v) / tot;
  return out;
}

function avgDist(runs: Array<{ weightedScores: Record<string, number> }>): Record<string, number> {
  const acc: Record<string, number> = {};
  for (const r of runs) {
    const d = toSov(r.weightedScores);
    for (const [k, v] of Object.entries(d)) acc[k] = (acc[k] ?? 0) + v / runs.length;
  }
  return acc;
}

function topN(dist: Record<string, number>, n: number): string[] {
  return Object.entries(dist)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([k]) => k);
}

async function runParametricCell(cell: any, openaiKey: string, geminiKey: string) {
  const channelId = cell.channel as ChannelId;
  const userPrompt = `Search Topic / Keyword: "${cell.keyword}"\nTarget Market / Country: United States\nUser Language: English`;
  const t0 = Date.now();

  let rawText = "";
  let inputTokens = 0;
  let cachedTokens = 0;
  let outputTokens = 0;
  let costUsd = 0;

  if (channelId === "chatgpt_app") {
    const resp = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-6.2-sol",
        prompt_cache_key: "fm_oss_parametric_v6_gpt-6.2-sol",
        input: [
          { role: "developer", content: PARAMETRIC_V6_PROMPT },
          { role: "user", content: userPrompt },
        ],
      }),
    });
    if (!resp.ok) throw new Error(`OpenAI HTTP ${resp.status}: ${await resp.text()}`);
    const payload = (await resp.json()) as any;
    rawText = (payload.output ?? [])
      .filter((item: any) => item.type === "message")
      .flatMap((item: any) => item.content ?? [])
      .filter((c: any) => c.type === "output_text" && typeof c.text === "string")
      .map((c: any) => c.text)
      .join("\n")
      .trim();
    inputTokens = payload.usage?.input_tokens ?? 0;
    cachedTokens = payload.usage?.input_tokens_details?.cached_tokens ?? 0;
    outputTokens = payload.usage?.output_tokens ?? 0;
    // GPT-6.2 Sol token rates (0 web_search tool calls): $1.75/1M in, $0.175/1M cached, $14.00/1M out
    costUsd = ((inputTokens - cachedTokens) * 1.75 + cachedTokens * 0.175 + outputTokens * 14.0) / 1_000_000;
  } else {
    const resp = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: {
        "x-goog-api-key": geminiKey,
        "Content-Type": "application/json",
        "Api-Revision": "2026-05-20",
      },
      body: JSON.stringify({
        model: "gemini-4-carbon",
        system_instruction: PARAMETRIC_V6_PROMPT,
        input: userPrompt,
        generation_config: { temperature: 0.2, thinking_level: "low" },
      }),
    });
    if (!resp.ok) throw new Error(`Gemini HTTP ${resp.status}: ${await resp.text()}`);
    const payload = (await resp.json()) as any;
    const outStep = (payload.steps ?? []).find((s: any) => s.type === "model_output");
    rawText = (outStep?.content ?? [])
      .filter((b: any) => b.type === "text" && typeof b.text === "string")
      .map((b: any) => b.text)
      .join("\n")
      .trim();
    inputTokens = payload.usage?.total_input_tokens ?? 0;
    cachedTokens = payload.usage?.total_cached_tokens ?? 0;
    outputTokens = payload.usage?.total_output_tokens ?? 0;
    // Gemini 4 Carbon token rates (0 google_search calls): $0.50/1M in, $0.05/1M cached, $3.00/1M out
    costUsd = ((inputTokens - cachedTokens) * 0.5 + cachedTokens * 0.05 + outputTokens * 3.0) / 1_000_000;
  }

  const parsed = parseUniversalCodebookResponse(
    rawText,
    cell.targetDomain,
    cell.brandName,
    [cell.targetDomain]
  );
  const weightedScores: Record<string, number> = {};
  for (const doms of Object.values(parsed.angles)) {
    doms.forEach((d, idx) => {
      if (!d) return;
      weightedScores[d] = (weightedScores[d] ?? 0) + (RANK_DECAY[idx] ?? 0.25);
    });
  }
  const tot = Object.values(weightedScores).reduce((a, b) => a + b, 0);
  const brainTargetSovPct = tot > 0 ? (100 * (weightedScores[cell.targetDomain] ?? 0)) / tot : 0;

  const gtDist = avgDist(cell.gtRuns);
  const gtTargetSovPct =
    cell.gtRuns.reduce((a: number, r: any) => a + r.targetSovPct, 0) / cell.gtRuns.length;
  const groundedV6TargetSovPct = cell.v6Runs[0].targetSovPct;

  const brainDist = toSov(weightedScores);
  const gtTop1 = topN(gtDist, 1)[0] ?? "-";
  const brainTop1 = topN(brainDist, 1)[0] ?? "-";
  const gtTop3 = new Set(topN(gtDist, 3));
  const brainTop3 = new Set(topN(brainDist, 3));
  const top3Overlap = [...gtTop3].filter((x) => brainTop3.has(x)).length / 3;
  const gtTotal = Object.values(gtDist).reduce((a, b) => a + b, 0) || 1;
  const wtdRecall =
    Object.entries(gtDist)
      .filter(([k]) => k in brainDist)
      .reduce((a, [, v]) => a + v, 0) / gtTotal;

  return {
    channel: channelId,
    model: cell.model,
    brandName: cell.brandName,
    targetDomain: cell.targetDomain,
    keyword: cell.keyword,
    rawText,
    inputTokens,
    cachedTokens,
    outputTokens,
    searchCalls: 0,
    costUsd,
    latencyMs: Date.now() - t0,
    entityCount: Object.keys(parsed.codebook).length,
    weightedScores,
    gtTargetSovPct,
    groundedV6TargetSovPct,
    brainTargetSovPct,
    ragLiftPp: gtTargetSovPct - brainTargetSovPct,
    gtTop1,
    brainTop1,
    top1Match: gtTop1 === brainTop1,
    top3Overlap,
    wtdRecall,
  };
}

function summarize(rows: any[], label: string) {
  const avg = (fn: (r: any) => number) => rows.reduce((a, r) => a + fn(r), 0) / rows.length;
  const maeBrain = avg((r) => Math.abs(r.brainTargetSovPct - r.gtTargetSovPct));
  const maeV6 = avg((r) => Math.abs(r.groundedV6TargetSovPct - r.gtTargetSovPct));
  const biasBrain = avg((r) => r.brainTargetSovPct - r.gtTargetSovPct);
  const top1 = 100 * avg((r) => (r.top1Match ? 1 : 0));
  const top3 = 100 * avg((r) => r.top3Overlap);
  const recW = 100 * avg((r) => r.wtdRecall);
  const outTok = rows.reduce((a, r) => a + r.outputTokens, 0);
  const cost = rows.reduce((a, r) => a + r.costUsd, 0);
  const costPer1k = (cost * 1000) / rows.length;
  console.log(
    `${label.padEnd(30)} | Brain MAE=${maeBrain.toFixed(2)}pp (bias ${biasBrain >= 0 ? "+" : ""}${biasBrain.toFixed(2)}) vs Grounded v6=${maeV6.toFixed(2)}pp | Top1=${top1.toFixed(1)}% | Top3=${top3.toFixed(1)}% | WtdRec=${recW.toFixed(1)}% | OutTok=${outTok} | $${costPer1k.toFixed(2)}/1k kws`
  );
}

async function main() {
  const env = { ...loadDevVars(), ...process.env };
  const openaiKey = env.OPENAI_API_KEY || "";
  const geminiKey = env.GEMINI_API_KEY || "";
  if (!openaiKey || !geminiKey) throw new Error("Missing API keys in .dev.vars");

  const data = JSON.parse(fs.readFileSync(IN_PATH, "utf8"));
  const cells = data.cells as any[];
  console.log(`Running 20-cell Parametric ("Brain-Only", 0 searches) benchmark...`);

  const rows = await Promise.all(cells.map((c) => runParametricCell(c, openaiKey, geminiKey)));
  rows.sort((a, b) => a.channel.localeCompare(b.channel) || a.brandName.localeCompare(b.brandName) || a.keyword.localeCompare(b.keyword));

  for (const r of rows) {
    console.log(
      `[${r.channel.padEnd(11)}] ${r.brandName.padEnd(12)} | ${r.keyword.slice(0, 38).padEnd(38)} | GT=${r.gtTargetSovPct.toFixed(1).padStart(5)}%  v6=${r.groundedV6TargetSovPct.toFixed(1).padStart(5)}%  Brain=${r.brainTargetSovPct.toFixed(1).padStart(5)}% (RAG lift ${r.ragLiftPp >= 0 ? "+" : ""}${r.ragLiftPp.toFixed(1)}) | #1 ${r.top1Match ? "OK  " : "MISS"} ($${r.costUsd.toFixed(4)})`
    );
  }

  console.log("\n=== SUMMARY (Brain-Only 0 Searches vs Grounded v6 against Live Full-Chats) ===");
  summarize(rows, "ALL 20 CELLS");
  summarize(rows.filter((r) => r.channel === "chatgpt_app"), "OPENAI chatgpt_app (10)");
  summarize(rows.filter((r) => r.channel === "gemini_app"), "GEMINI gemini_app (10)");
  summarize(rows.filter((r) => r.brandName === "Supabase"), "SHORT-HEAD: Dev SaaS (10)");
  summarize(rows.filter((r) => r.brandName === "Aman Resorts"), "LONG-TAIL: Hospitality (10)");

  fs.writeFileSync(
    OUT_PATH,
    JSON.stringify({ capturedAt: new Date().toISOString(), promptVersion: "parametric_v6", cells: rows }, null, 2)
  );
  console.log(`\nSaved ${rows.length} parametric cells to ${OUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
