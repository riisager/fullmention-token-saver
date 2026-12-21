/**
 * CLI Argument Parser, `.dev.vars` Loader & Help Menu (`src/cli/args.ts`).
 */

import fs from "node:fs";
import { parseArgs } from "node:util";
import {
  BENCHMARK_PRESETS,
  getPresetKeywordsWithClusters,
  type BenchmarkPresetId,
} from "../benchmarks/index.ts";
import {
  ALL_BUYER_ANGLES,
  ALL_CHANNEL_IDS,
  CHANNELS,
  parseKeywordBatchText,
  type BuyerAngleId,
  type ChannelId,
  type KeywordClusterPair,
} from "../core/index.ts";

export type CliScanMode = "codebook" | "hybrid" | "full-chat";

export interface CliScanOptions {
  brandName: string;
  targetDomain: string;
  ownedAliases: string[];
  country: string;
  language: string;
  channels: ChannelId[];
  keywords: KeywordClusterPair[];
  mode: CliScanMode;
  deepDiveGaps: number;
  angles: BuyerAngleId[];
  concurrency: number;
  outJsonPath: string;
  outCsvPath?: string;
  dryRun: boolean;
  noSearch: boolean;
  openaiKey: string;
  geminiKey: string;
}

function loadLocalDevVars(): Record<string, string> {
  const vars: Record<string, string> = {};
  if (!fs.existsSync(".dev.vars")) return vars;

  for (const raw of fs.readFileSync(".dev.vars", "utf-8").split(/\r?\n/)) {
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

export function parseKeywordInput(input: string): KeywordClusterPair[] {
  const rawText = fs.existsSync(input)
    ? fs.readFileSync(input, "utf-8")
    : input.split(",").join("\n");
  return parseKeywordBatchText(rawText, "CLI Batch", 10_000);
}

export function printCliHelp(): void {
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
  --no-search              Parametric ("Brain-Only") mode: disables live web search ($0 search cost)
  --help                   Show this help message

Environment variables (or .dev.vars):
  OPENAI_API_KEY           Required when chatgpt_app is enabled
  GEMINI_API_KEY           Required when gemini_app or ai_overviews is enabled
`);
}

export function resolveCliOptions(
  argv: string[],
  env: NodeJS.ProcessEnv
): CliScanOptions | null {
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
      "no-search": { type: "boolean", default: false },
      help: { type: "boolean", default: false },
    },
    allowPositionals: false,
  });

  if (values.help) {
    printCliHelp();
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
  const explicitGapCount =
    values["deep-dive-gaps"] !== undefined ? Number(values["deep-dive-gaps"]) : undefined;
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
    noSearch: Boolean(values["no-search"]),
    openaiKey,
    geminiKey,
  };
}
