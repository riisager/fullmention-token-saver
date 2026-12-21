#!/usr/bin/env node
/**
 * FullMention Held-Out Validation & Noise-Floor Benchmark (`src/cli/validate-heldout.ts`).
 *
 * Independently tests Codebook v6 (N=1), Codebook v7 (N=1), and Codebook v7 (N=3 Consensus)
 * against N=3 repeated unconstrained full-text consumer chats on 10 brand-new held-out
 * challenger keywords (Luxury Hospitality & Challenger Dev SaaS) with ZERO in-sample tuning.
 *
 * Usage:
 *   npm run validate:heldout -- --dry-run
 *   OPENAI_API_KEY="sk-..." GEMINI_API_KEY="AIza..." npm run validate:heldout
 */

import fs from "node:fs";
import path from "node:path";
import {
  ALL_BUYER_ANGLES,
  CHANNELS,
  cleanDomain,
  RANK_DECAY,
  UNIVERSAL_GROUNDED_CODEBOOK_V6_PROMPT,
  UNIVERSAL_GROUNDED_CODEBOOK_V7_PROMPT,
  type BuyerAngleId,
  type ChannelId,
  type IntentType,
} from "../core/index.ts";
import {
  executeChannelProbe,
  executeFullChatProbe,
  fetchWithTransientRetry,
} from "../providers/index.ts";

function loadDevVars(): void {
  const p = path.resolve(".dev.vars");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[k]) process.env[k] = v;
  }
}

interface HeldOutKeywordSpec {
  groupId: "luxury_hospitality" | "challenger_dev_saas";
  groupName: string;
  brandName: string;
  targetDomain: string;
  ownedAliases: string[];
  intent: IntentType;
  keyword: string;
}

const HELDOUT_KEYWORDS: HeldOutKeywordSpec[] = [
  // Vertical 1: Luxury Hospitality & Resorts (Challenger / Ultra-Luxury Target: Aman Resorts)
  {
    groupId: "luxury_hospitality",
    groupName: "Luxury Hospitality (Aman Resorts)",
    brandName: "Aman Resorts",
    targetDomain: "aman.com",
    ownedAliases: ["aman", "amanyara", "amangiri", "amanera"],
    intent: "SERVICE_PROVIDER",
    keyword: "best luxury beach resorts in mexico",
  },
  {
    groupId: "luxury_hospitality",
    groupName: "Luxury Hospitality (Aman Resorts)",
    brandName: "Aman Resorts",
    targetDomain: "aman.com",
    ownedAliases: ["aman", "amanyara", "amangiri", "amanera"],
    intent: "SERVICE_PROVIDER",
    keyword: "best ultra luxury wellness resorts in the caribbean",
  },
  {
    groupId: "luxury_hospitality",
    groupName: "Luxury Hospitality (Aman Resorts)",
    brandName: "Aman Resorts",
    targetDomain: "aman.com",
    ownedAliases: ["aman", "amanyara", "amangiri", "amanera"],
    intent: "SERVICE_PROVIDER",
    keyword: "best luxury desert resorts in the united states",
  },
  {
    groupId: "luxury_hospitality",
    groupName: "Luxury Hospitality (Aman Resorts)",
    brandName: "Aman Resorts",
    targetDomain: "aman.com",
    ownedAliases: ["aman", "amanyara", "amangiri", "amanera"],
    intent: "SERVICE_PROVIDER",
    keyword: "best five star ski resorts in the us",
  },
  {
    groupId: "luxury_hospitality",
    groupName: "Luxury Hospitality (Aman Resorts)",
    brandName: "Aman Resorts",
    targetDomain: "aman.com",
    ownedAliases: ["aman", "amanyara", "amangiri", "amanera"],
    intent: "SERVICE_PROVIDER",
    keyword: "best private island luxury resorts",
  },

  // Vertical 2: Challenger Developer SaaS (Mid-Tier Challenger Target: Supabase)
  {
    groupId: "challenger_dev_saas",
    groupName: "Challenger Dev SaaS (Supabase)",
    brandName: "Supabase",
    targetDomain: "supabase.com",
    ownedAliases: ["supabase"],
    intent: "SOFTWARE_DIGITAL",
    keyword: "best postgres hosting for startups",
  },
  {
    groupId: "challenger_dev_saas",
    groupName: "Challenger Dev SaaS (Supabase)",
    brandName: "Supabase",
    targetDomain: "supabase.com",
    ownedAliases: ["supabase"],
    intent: "SOFTWARE_DIGITAL",
    keyword: "best open source backend as a service",
  },
  {
    groupId: "challenger_dev_saas",
    groupName: "Challenger Dev SaaS (Supabase)",
    brandName: "Supabase",
    targetDomain: "supabase.com",
    ownedAliases: ["supabase"],
    intent: "SOFTWARE_DIGITAL",
    keyword: "best firebase alternative for web apps",
  },
  {
    groupId: "challenger_dev_saas",
    groupName: "Challenger Dev SaaS (Supabase)",
    brandName: "Supabase",
    targetDomain: "supabase.com",
    ownedAliases: ["supabase"],
    intent: "SOFTWARE_DIGITAL",
    keyword: "best realtime database for saas apps",
  },
  {
    groupId: "challenger_dev_saas",
    groupName: "Challenger Dev SaaS (Supabase)",
    brandName: "Supabase",
    targetDomain: "supabase.com",
    ownedAliases: ["supabase"],
    intent: "SOFTWARE_DIGITAL",
    keyword: "best managed postgresql with built in auth",
  },
];

interface ExtractedBrand {
  name: string;
  domain: string;
  role: "B" | "P" | "M" | "S";
}

interface FullChatAngleRun {
  angle: BuyerAngleId;
  outputTokens: number;
  thoughtTokens: number;
  searchCalls: number;
  costUsd: number;
  extractedEntities: ExtractedBrand[];
}

interface FullChatSingleRun {
  runIndex: number;
  angles: FullChatAngleRun[];
  totalOutputTokens: number;
  totalSearchCalls: number;
  totalCostUsd: number;
  weightedScores: Record<string, number>;
  targetSovPct: number;
}

interface CodebookSingleRun {
  runIndex: number;
  version: "v6" | "v7";
  rawText: string;
  outputTokens: number;
  thoughtTokens: number;
  cachedTokens: number;
  searchCalls: number;
  costUsd: number;
  entityCount: number;
  weightedScores: Record<string, number>;
  targetSovPct: number;
}

interface HeldOutCellResult {
  key: string;
  groupId: HeldOutKeywordSpec["groupId"];
  groupName: string;
  brandName: string;
  targetDomain: string;
  keyword: string;
  channel: ChannelId;
  model: string;
  gtRuns: FullChatSingleRun[];
  v6Runs: CodebookSingleRun[];
  v7Runs: CodebookSingleRun[];
}

interface HeldOutDataset {
  capturedAt: string;
  runsPerArm: number;
  channels: ChannelId[];
  cells: HeldOutCellResult[];
}

function canonicalKey(domain: string, name: string): string {
  const dom = cleanDomain(domain);
  if (dom && dom.includes(".")) return dom;
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function isTargetKey(
  key: string,
  targetDomain: string,
  brandName: string,
  aliases: string[]
): boolean {
  const cleanTarget = cleanDomain(targetDomain);
  if (cleanTarget && (key === cleanTarget || key.includes(cleanTarget))) return true;
  const brandNorm = brandName.toLowerCase().replace(/[^a-z0-9]/g, "");
  const keyNorm = key.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (brandNorm && keyNorm.includes(brandNorm)) return true;
  return aliases.some((a) => {
    const an = a.toLowerCase().replace(/[^a-z0-9]/g, "");
    return an.length >= 3 && keyNorm.includes(an);
  });
}

function scoreRankedLists(lists: string[][]): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const list of lists) {
    const seen = new Set<string>();
    for (let i = 0; i < Math.min(list.length, RANK_DECAY.length); i++) {
      const k = list[i];
      if (!k || seen.has(k)) continue;
      seen.add(k);
      const w = RANK_DECAY[i] ?? 0.05;
      scores[k] = Number(((scores[k] ?? 0) + w).toFixed(4));
    }
  }
  return scores;
}

function computeTargetSov(
  scores: Record<string, number>,
  targetDomain: string,
  brandName: string,
  aliases: string[]
): number {
  let total = 0;
  let target = 0;
  for (const [k, w] of Object.entries(scores)) {
    total += w;
    if (isTargetKey(k, targetDomain, brandName, aliases)) {
      target += w;
    }
  }
  return total > 0 ? Number(((target / total) * 100).toFixed(2)) : 0;
}

function averageScoreMaps(maps: Array<Record<string, number>>): Record<string, number> {
  if (maps.length === 0) return {};
  const summed: Record<string, number> = {};
  for (const m of maps) {
    for (const [k, v] of Object.entries(m)) {
      summed[k] = (summed[k] ?? 0) + v;
    }
  }
  const averaged: Record<string, number> = {};
  for (const [k, v] of Object.entries(summed)) {
    averaged[k] = Number((v / maps.length).toFixed(4));
  }
  return averaged;
}

function rankedKeys(scores: Record<string, number>): string[] {
  return Object.entries(scores)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([k]) => k);
}

function compareScoreMaps(
  reference: Record<string, number>,
  candidate: Record<string, number>
): {
  top1Match: number;
  top3Overlap: number;
  brandRecallUnweighted: number;
  brandRecallWeighted: number;
} {
  const refTop = rankedKeys(reference);
  const candTop = rankedKeys(candidate);
  const top1Match = refTop[0] && candTop[0] && refTop[0] === candTop[0] ? 1 : 0;
  const ref3 = new Set(refTop.slice(0, 3));
  const cand3 = new Set(candTop.slice(0, 3));
  const overlap3 = [...ref3].filter((k) => cand3.has(k)).length;
  const top3Overlap = ref3.size > 0 ? overlap3 / ref3.size : 0;

  let totalBrands = 0;
  let foundBrands = 0;
  let totalWeight = 0;
  let foundWeight = 0;
  for (const [k, w] of Object.entries(reference)) {
    totalBrands += 1;
    totalWeight += w;
    if ((candidate[k] ?? 0) > 0) {
      foundBrands += 1;
      foundWeight += w;
    }
  }

  return {
    top1Match,
    top3Overlap,
    brandRecallUnweighted: totalBrands > 0 ? foundBrands / totalBrands : 0,
    brandRecallWeighted: totalWeight > 0 ? foundWeight / totalWeight : 0,
  };
}

async function extractEntitiesFromFullChat(
  answerText: string,
  keys: { geminiKey?: string; openaiKey?: string }
): Promise<ExtractedBrand[]> {
  const instruction =
    'Extract up to 8 recommended brands, platforms, resorts, retailers, or review portals in order of recommendation prominence from the text below. Return ONLY valid JSON array: [{"name":"Brand","domain":"rootdomain.com","role":"B|P|M|S"}]. No markdown fences.';

  if (keys.geminiKey) {
    const resp = await fetchWithTransientRetry(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent",
      {
        method: "POST",
        headers: {
          "x-goog-api-key": keys.geminiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: `${instruction}\n\nTEXT:\n${answerText.slice(0, 6000)}` }] }],
          generationConfig: {
            temperature: 0,
            responseMimeType: "application/json",
          },
        }),
      },
      "Gemini Extractor"
    );
    const data = (await resp.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "[]";
    return parseExtractedJson(raw);
  }

  if (keys.openaiKey) {
    const resp = await fetchWithTransientRetry(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${keys.openaiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-6.2-sol",
          input: [
            { role: "developer", content: instruction },
            { role: "user", content: answerText.slice(0, 6000) },
          ],
        }),
      },
      "OpenAI Extractor"
    );
    const data = (await resp.json()) as {
      output?: Array<{ content?: Array<{ text?: string }> }>;
    };
    const raw =
      data.output
        ?.flatMap((o) => o.content ?? [])
        .map((c) => c.text ?? "")
        .join("") ?? "[]";
    return parseExtractedJson(raw);
  }

  return [];
}

function parseExtractedJson(raw: string): ExtractedBrand[] {
  try {
    const cleaned = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    const parsed = JSON.parse(cleaned) as unknown;
    if (!Array.isArray(parsed)) return [];
    const out: ExtractedBrand[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const obj = item as Record<string, unknown>;
      const name = typeof obj.name === "string" ? obj.name.trim() : "";
      const domain = typeof obj.domain === "string" ? cleanDomain(obj.domain) : "";
      const rawRole = typeof obj.role === "string" ? obj.role.trim().toUpperCase() : "B";
      const role: "B" | "P" | "M" | "S" =
        rawRole === "P" || rawRole === "M" || rawRole === "S" ? rawRole : "B";
      if (name || domain) {
        out.push({ name: name || domain, domain: domain || name, role });
      }
    }
    return out.slice(0, 8);
  } catch {
    return [];
  }
}

function summarizeReport(dataset: HeldOutDataset): void {
  const cells = dataset.cells;
  if (cells.length === 0) return;

  // 1. Native Full-Chat Noise Floor (pairwise Run i vs Run j on identical keyword+channel)
  const nfTop1: number[] = [];
  const nfTop3: number[] = [];
  const nfRecUnw: number[] = [];
  const nfRecW: number[] = [];
  const nfMae: number[] = [];

  for (const c of cells) {
    for (let i = 0; i < c.gtRuns.length; i++) {
      for (let j = i + 1; j < c.gtRuns.length; j++) {
        const a = c.gtRuns[i];
        const b = c.gtRuns[j];
        if (!a || !b) continue;
        const m = compareScoreMaps(a.weightedScores, b.weightedScores);
        nfTop1.push(m.top1Match);
        nfTop3.push(m.top3Overlap);
        nfRecUnw.push(m.brandRecallUnweighted);
        nfRecW.push(m.brandRecallWeighted);
        nfMae.push(Math.abs(a.targetSovPct - b.targetSovPct));
      }
    }
  }

  const avg = (arr: number[]) =>
    arr.length > 0 ? arr.reduce((s, x) => s + x, 0) / arr.length : 0;

  type ArmMetrics = {
    label: string;
    mae: number[];
    bias: number[];
    top1: number[];
    top3: number[];
    recUnw: number[];
    recW: number[];
    outTok: number;
    searches: number;
    costUsd: number;
  };

  const makeArm = (label: string): ArmMetrics => ({
    label,
    mae: [],
    bias: [],
    top1: [],
    top3: [],
    recUnw: [],
    recW: [],
    outTok: 0,
    searches: 0,
    costUsd: 0,
  });

  const v6Arm = makeArm("Codebook v6 (N=1)");
  const v7N1Arm = makeArm("Codebook v7 (N=1)");
  const v7N3Arm = makeArm(`Codebook v7 (N=${dataset.runsPerArm} Consensus)`);
  let gtTotalOutTok = 0;
  let gtTotalSearches = 0;
  let gtTotalCost = 0;

  for (const c of cells) {
    const gtConsensusScores = averageScoreMaps(c.gtRuns.map((r) => r.weightedScores));
    const gtConsensusTargetSov = avg(c.gtRuns.map((r) => r.targetSovPct));

    // Track 1x full-chat footprint for fair comparison
    const firstGt = c.gtRuns[0];
    if (firstGt) {
      gtTotalOutTok += firstGt.totalOutputTokens;
      gtTotalSearches += firstGt.totalSearchCalls;
      gtTotalCost += firstGt.totalCostUsd;
    }

    const v6 = c.v6Runs[0];
    if (v6) {
      const m = compareScoreMaps(gtConsensusScores, v6.weightedScores);
      v6Arm.mae.push(Math.abs(v6.targetSovPct - gtConsensusTargetSov));
      v6Arm.bias.push(v6.targetSovPct - gtConsensusTargetSov);
      v6Arm.top1.push(m.top1Match);
      v6Arm.top3.push(m.top3Overlap);
      v6Arm.recUnw.push(m.brandRecallUnweighted);
      v6Arm.recW.push(m.brandRecallWeighted);
      v6Arm.outTok += v6.outputTokens;
      v6Arm.searches += v6.searchCalls;
      v6Arm.costUsd += v6.costUsd;
    }

    const v7First = c.v7Runs[0];
    if (v7First) {
      const m = compareScoreMaps(gtConsensusScores, v7First.weightedScores);
      v7N1Arm.mae.push(Math.abs(v7First.targetSovPct - gtConsensusTargetSov));
      v7N1Arm.bias.push(v7First.targetSovPct - gtConsensusTargetSov);
      v7N1Arm.top1.push(m.top1Match);
      v7N1Arm.top3.push(m.top3Overlap);
      v7N1Arm.recUnw.push(m.brandRecallUnweighted);
      v7N1Arm.recW.push(m.brandRecallWeighted);
      v7N1Arm.outTok += v7First.outputTokens;
      v7N1Arm.searches += v7First.searchCalls;
      v7N1Arm.costUsd += v7First.costUsd;
    }

    if (c.v7Runs.length > 0) {
      const v7ConsScores = averageScoreMaps(c.v7Runs.map((r) => r.weightedScores));
      const v7ConsTargetSov = avg(c.v7Runs.map((r) => r.targetSovPct));
      const m = compareScoreMaps(gtConsensusScores, v7ConsScores);
      v7N3Arm.mae.push(Math.abs(v7ConsTargetSov - gtConsensusTargetSov));
      v7N3Arm.bias.push(v7ConsTargetSov - gtConsensusTargetSov);
      v7N3Arm.top1.push(m.top1Match);
      v7N3Arm.top3.push(m.top3Overlap);
      v7N3Arm.recUnw.push(m.brandRecallUnweighted);
      v7N3Arm.recW.push(m.brandRecallWeighted);
      for (const r of c.v7Runs) {
        v7N3Arm.outTok += r.outputTokens;
        v7N3Arm.searches += r.searchCalls;
        v7N3Arm.costUsd += r.costUsd;
      }
    }
  }

  console.log("\n=== HELD-OUT BENCHMARK RESULTS (ZERO IN-SAMPLE TUNING) ===\n");
  console.log(
    "| Arm | Per-Kw Target MAE | Cluster Bias | Top-1 Match | Top-3 Overlap | Brand Recall (Unw / Wtd) | Output Tokens | Searches | Cost |"
  );
  console.log("| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |");
  console.log(
    `| **Native Full-Chat Noise Floor (Run i vs j)** | **${avg(nfMae).toFixed(2)} pp** | 0.00 pp | **${(avg(nfTop1) * 100).toFixed(1)}%** | **${(avg(nfTop3) * 100).toFixed(1)}%** | **${(avg(nfRecUnw) * 100).toFixed(1)}% / ${(avg(nfRecW) * 100).toFixed(1)}%** | ${gtTotalOutTok.toLocaleString()} (1x) | ${gtTotalSearches} (1x) | $${gtTotalCost.toFixed(2)} (1x) |`
  );
  for (const arm of [v6Arm, v7N1Arm, v7N3Arm]) {
    console.log(
      `| ${arm.label} | ${avg(arm.mae).toFixed(2)} pp | ${avg(arm.bias) >= 0 ? "+" : ""}${avg(arm.bias).toFixed(2)} pp | ${(avg(arm.top1) * 100).toFixed(1)}% | ${(avg(arm.top3) * 100).toFixed(1)}% | ${(avg(arm.recUnw) * 100).toFixed(1)}% / ${(avg(arm.recW) * 100).toFixed(1)}% | ${arm.outTok.toLocaleString()} | ${arm.searches} | $${arm.costUsd.toFixed(2)} |`
    );
  }
}

async function main(): Promise<void> {
  loadDevVars();
  const argv = process.argv.slice(2);
  const dryRun = argv.includes("--dry-run");

  const getArg = (flag: string, fallback: string): string => {
    const idx = argv.indexOf(flag);
    return idx >= 0 && argv[idx + 1] ? (argv[idx + 1] as string) : fallback;
  };

  const runsPerArm = Math.max(2, Math.min(5, Number(getArg("--runs", "3")) || 3));
  const outPath = path.resolve(getArg("--out", "public/heldout-v7-validation.json"));
  const channelArg = getArg("--channels", "chatgpt_app,gemini_app");
  const channels = channelArg
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is ChannelId => s in CHANNELS);

  const totalCells = HELDOUT_KEYWORDS.length * channels.length;
  const fullChatCalls = totalCells * runsPerArm * 4;
  const v6Calls = totalCells;
  const v7Calls = totalCells * runsPerArm;

  // Empirical unit cost estimates from 360-chat benchmark ($0.059/full-chat avg, $0.0197/codebook avg)
  const estFullChatUsd = fullChatCalls * 0.055;
  const estCodebookUsd = (v6Calls + v7Calls) * 0.022;
  const estTotalUsd = estFullChatUsd + estCodebookUsd;

  console.log("=== FullMention Held-Out + Noise Floor Validation (Codebook v6 vs. v7) ===");
  console.log(`Held-Out Keywords: ${HELDOUT_KEYWORDS.length} (0% overlap with Stripe/HubSpot/Sephora)`);
  console.log(`Channels:          ${channels.join(", ")}`);
  console.log(`Repeated Runs (N): ${runsPerArm} (for both Full-Chat Noise Floor & Codebook v7 Consensus)`);
  console.log(`Output JSON:       ${outPath}\n`);

  console.log("Held-Out Keyword Set:");
  for (const [idx, kw] of HELDOUT_KEYWORDS.entries()) {
    console.log(`  ${String(idx + 1).padStart(2, "0")}. [${kw.groupName}] "${kw.keyword}" (${kw.targetDomain})`);
  }

  console.log("\nAPI Call & Cost Plan:");
  console.log(`  - Control Arm (N=${runsPerArm} Full Chats x 4 angles): ${fullChatCalls} grounded chats (~$${estFullChatUsd.toFixed(2)})`);
  console.log(`  - Codebook v6 (N=1):                       ${v6Calls} grounded calls`);
  console.log(`  - Codebook v7 (N=${runsPerArm} Consensus):             ${v7Calls} grounded calls (~$${estCodebookUsd.toFixed(2)} for all codebook calls)`);
  console.log(`  - Estimated Total Raw API Spend:           ~$${estTotalUsd.toFixed(2)} (less with Gemini 5,000 free monthly searches)\n`);

  if (dryRun) {
    console.log("Dry-run complete (0 API calls executed). Remove --dry-run to execute live benchmark.");
    return;
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim() ?? "";
  const geminiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  for (const ch of channels) {
    if (CHANNELS[ch].provider === "openai" && !openaiKey) {
      throw new Error("Missing OPENAI_API_KEY in environment or .dev.vars");
    }
    if (CHANNELS[ch].provider === "gemini" && !geminiKey) {
      throw new Error("Missing GEMINI_API_KEY in environment or .dev.vars");
    }
  }

  let dataset: HeldOutDataset = {
    capturedAt: new Date().toISOString(),
    runsPerArm,
    channels,
    cells: [],
  };

  if (fs.existsSync(outPath)) {
    try {
      const existing = JSON.parse(fs.readFileSync(outPath, "utf8")) as HeldOutDataset;
      if (Array.isArray(existing.cells)) {
        dataset = existing;
        console.log(`Resuming from checkpoint: ${dataset.cells.length}/${totalCells} cells already completed.`);
      }
    } catch {
      // Ignore malformed checkpoint
    }
  }

  const completedKeys = new Set(dataset.cells.map((c) => c.key));
  const pendingTasks: Array<{ kw: HeldOutKeywordSpec; channel: ChannelId; key: string }> = [];
  for (const kw of HELDOUT_KEYWORDS) {
    for (const channel of channels) {
      const key = `${kw.groupId}::${kw.keyword}::${channel}`;
      if (!completedKeys.has(key)) {
        pendingTasks.push({ kw, channel, key });
      }
    }
  }

  const CELL_CONCURRENCY = 3;
  let nextIdx = 0;

  const runWorker = async (): Promise<void> => {
    while (nextIdx < pendingTasks.length) {
      const task = pendingTasks[nextIdx++];
      if (!task) break;
      const { kw, channel, key } = task;

      const apiKey = CHANNELS[channel].provider === "openai" ? openaiKey : geminiKey;
      console.log(`\nRunning [${channel}] "${kw.keyword}" (target: ${kw.brandName})...`);

      // 1. Control Arm: N independent unconstrained full chats (4 angles in parallel per run)
      const gtRuns: FullChatSingleRun[] = [];
      for (let r = 1; r <= runsPerArm; r++) {
        const angleResults = await Promise.all(
          ALL_BUYER_ANGLES.map(async (angle) => {
            const fc = await executeFullChatProbe({
              keyword: kw.keyword,
              intent: kw.intent,
              angle,
              country: "United States",
              language: "English",
              channelId: channel,
              apiKey,
              isGeminiSearchFree: false,
            });
            const extracted = await extractEntitiesFromFullChat(fc.responseText, {
              geminiKey:
                CHANNELS[channel].provider === "gemini" && geminiKey ? geminiKey : undefined,
              openaiKey: openaiKey || undefined,
            });
            const angleRun: FullChatAngleRun = {
              angle,
              outputTokens: fc.outputTokens,
              thoughtTokens: fc.thoughtTokens,
              searchCalls: fc.searchCalls,
              costUsd: fc.costUsd,
              extractedEntities: extracted,
            };
            return {
              angleRun,
              list: extracted.map((e) => canonicalKey(e.domain, e.name)),
            };
          })
        );
        const angleRuns = angleResults.map((x) => x.angleRun);
        const lists = angleResults.map((x) => x.list);
        const weightedScores = scoreRankedLists(lists);
        const targetSovPct = computeTargetSov(
          weightedScores,
          kw.targetDomain,
          kw.brandName,
          kw.ownedAliases
        );
        gtRuns.push({
          runIndex: r,
          angles: angleRuns,
          totalOutputTokens: angleRuns.reduce((s, a) => s + a.outputTokens, 0),
          totalSearchCalls: angleRuns.reduce((s, a) => s + a.searchCalls, 0),
          totalCostUsd: Number(angleRuns.reduce((s, a) => s + a.costUsd, 0).toFixed(6)),
          weightedScores,
          targetSovPct,
        });
        console.log(`  [${channel}] "${kw.keyword}" GT Run ${r}/${runsPerArm}: targetSoV=${targetSovPct}%`);
      }

      // 2. Codebook v6 (N=1)
      const v6Probe = await executeChannelProbe({
        keyword: kw.keyword,
        country: "United States",
        language: "English",
        channelId: channel,
        apiKey,
        targetDomain: kw.targetDomain,
        brandName: kw.brandName,
        ownedAliases: kw.ownedAliases,
        isGeminiSearchFree: false,
        systemPromptOverride: UNIVERSAL_GROUNDED_CODEBOOK_V6_PROMPT,
        cacheKeyVersion: "v6",
      });
      const v6Lists = ALL_BUYER_ANGLES.map((a) => v6Probe.parsed.angles[a] ?? []);
      const v6Scores = scoreRankedLists(v6Lists);
      const v6TargetSov = computeTargetSov(v6Scores, kw.targetDomain, kw.brandName, kw.ownedAliases);
      const v6Runs: CodebookSingleRun[] = [
        {
          runIndex: 1,
          version: "v6",
          rawText: v6Probe.rawText,
          outputTokens: v6Probe.outputTokens,
          thoughtTokens: v6Probe.thoughtTokens,
          cachedTokens: v6Probe.cachedTokens,
          searchCalls: v6Probe.searchCalls,
          costUsd: v6Probe.costUsd,
          entityCount: v6Probe.parsed.entities.length,
          weightedScores: v6Scores,
          targetSovPct: v6TargetSov,
        },
      ];
      console.log(`  [${channel}] "${kw.keyword}" v6 (N=1): targetSoV=${v6TargetSov}% (${v6Probe.parsed.entities.length} ents, ${v6Probe.outputTokens} tok)`);

      // 3. Codebook v7 (N=runsPerArm Consensus in parallel)
      const v7Runs: CodebookSingleRun[] = await Promise.all(
        Array.from({ length: runsPerArm }, async (_, idx) => {
          const r = idx + 1;
          const v7Probe = await executeChannelProbe({
            keyword: kw.keyword,
            country: "United States",
            language: "English",
            channelId: channel,
            apiKey,
            targetDomain: kw.targetDomain,
            brandName: kw.brandName,
            ownedAliases: kw.ownedAliases,
            isGeminiSearchFree: false,
            systemPromptOverride: UNIVERSAL_GROUNDED_CODEBOOK_V7_PROMPT,
            cacheKeyVersion: "v7",
            temperatureOverride: 0.3,
          });
          const v7Lists = ALL_BUYER_ANGLES.map((a) => v7Probe.parsed.angles[a] ?? []);
          const v7Scores = scoreRankedLists(v7Lists);
          const v7TargetSov = computeTargetSov(
            v7Scores,
            kw.targetDomain,
            kw.brandName,
            kw.ownedAliases
          );
          return {
            runIndex: r,
            version: "v7" as const,
            rawText: v7Probe.rawText,
            outputTokens: v7Probe.outputTokens,
            thoughtTokens: v7Probe.thoughtTokens,
            cachedTokens: v7Probe.cachedTokens,
            searchCalls: v7Probe.searchCalls,
            costUsd: v7Probe.costUsd,
            entityCount: v7Probe.parsed.entities.length,
            weightedScores: v7Scores,
            targetSovPct: v7TargetSov,
          };
        })
      );
      const v7AvgSov = (v7Runs.reduce((s, x) => s + x.targetSovPct, 0) / v7Runs.length).toFixed(1);
      console.log(`  [${channel}] "${kw.keyword}" v7 (N=${runsPerArm}): avgTargetSoV=${v7AvgSov}% (${dataset.cells.length + 1}/${totalCells} cells done)`);

      dataset.cells.push({
        key,
        groupId: kw.groupId,
        groupName: kw.groupName,
        brandName: kw.brandName,
        targetDomain: kw.targetDomain,
        keyword: kw.keyword,
        channel,
        model: CHANNELS[channel].model,
        gtRuns,
        v6Runs,
        v7Runs,
      });
      dataset.capturedAt = new Date().toISOString();

      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, JSON.stringify(dataset, null, 2), "utf8");
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(CELL_CONCURRENCY, Math.max(1, pendingTasks.length)) }, () =>
      runWorker()
    )
  );

  summarizeReport(dataset);
}

main().catch((err) => {
  console.error("validate-heldout failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
