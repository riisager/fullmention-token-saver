import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  Coins,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  FlaskConical,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Menu,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Terminal,
  X,
  Zap,
} from "lucide-react";
import {
  aggregateProbeResults,
  type ProbeResultRow,
} from "../shared/aggregator.ts";
import {
  BENCHMARK_PRESETS,
  getPresetBenchmarkRows,
  getPresetKeywordsWithClusters,
  hydrateLivePresetRows,
  type BenchmarkPresetSpec,
  type LiveBenchmarks900Payload,
} from "../shared/benchmarks.ts";
import {
  ALL_CHANNEL_IDS,
  CHANNELS,
  estimateScanCost,
  type ChannelId,
} from "../shared/channels.ts";
import type { GroundTruthBenchmarkPayload } from "../shared/groundTruthSummary.ts";
import { UNIVERSAL_GROUNDED_CODEBOOK_PROMPT } from "../shared/prompt.ts";
import GroundTruthPanel from "./components/GroundTruthPanel.tsx";
import VisualExplainerPage from "./components/VisualExplainerPage.tsx";
import {
  BrandLogo,
  KpiCard,
  SavingsPill,
  SegmentedGroup,
  SlideOverDrawer,
  StatusBadge,
  SurfaceCard,
} from "./components/Primitives.tsx";
import {
  clearCustomCheckpoint,
  loadCustomCheckpoint,
  saveCustomCheckpoint,
  type CustomRunCheckpoint,
} from "./lib/idbStore.ts";

type DatasetId = BenchmarkPresetSpec["id"] | "custom_live";
type TabId = "explainer" | "overview" | "ground_truth" | "matrix" | "runner" | "architecture";

const CHANNEL_UI: Record<
  ChannelId,
  { label: string; model: string; tone: "success" | "accent" | "neutral"; provider: "openai" | "gemini" }
> = {
  chatgpt_app: {
    label: "ChatGPT App",
    model: "gpt-6.2-sol",
    tone: "success",
    provider: "openai",
  },
  gemini_app: {
    label: "Gemini App",
    model: "gemini-4-carbon",
    tone: "accent",
    provider: "gemini",
  },
  ai_overviews: {
    label: "AI Overviews",
    model: "gemini-4-hydrogen",
    tone: "neutral",
    provider: "gemini",
  },
};

const ROLE_UI: Record<string, { label: string; tone: "accent" | "success" | "warning" | "neutral" }> = {
  B: { label: "Brand / SaaS", tone: "accent" },
  P: { label: "Retailer / Provider", tone: "success" },
  M: { label: "Portal / Marketplace", tone: "warning" },
  S: { label: "Authority Source", tone: "neutral" },
};

const ANGLE_LABELS: Record<string, string> = {
  A1: "A1 · Mainstream Best-Overall",
  A2: "A2 · Best Value / Startup / Budget",
  A3: "A3 · Enterprise / Specialist Quality",
  A4: "A4 · Ready-to-Buy / Where to Purchase",
};

function parseKeywordLines(rawText: string): Array<{ keyword: string; cluster: string }> {
  const seen = new Set<string>();
  const out: Array<{ keyword: string; cluster: string }> = [];
  for (const rawLine of rawText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const [kwPart, clusterPart] = line.split("|");
    const kw = (kwPart ?? "").trim();
    if (!kw) continue;
    const key = kw.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      keyword: kw,
      cluster: (clusterPart ?? "").trim() || "Custom Batch",
    });
    if (out.length >= 2500) break;
  }
  return out;
}

function buildThousandKeywordScaleList(presetId: BenchmarkPresetSpec["id"]): string {
  const base = getPresetKeywordsWithClusters(presetId);
  const modifiers = [
    "",
    "best ",
    "top rated ",
    "affordable ",
    "enterprise ",
    "for small business",
    "comparison 2026",
    "alternatives",
    "reviews and pricing",
    "trusted providers",
  ];
  const lines: string[] = [];
  const seen = new Set<string>();

  for (const mod of modifiers) {
    for (const item of base) {
      const kw = mod.endsWith(" ")
        ? `${mod}${item.keyword}`
        : mod
        ? `${item.keyword} ${mod}`
        : item.keyword;
      const clean = kw.trim();
      if (!seen.has(clean.toLowerCase())) {
        seen.add(clean.toLowerCase());
        lines.push(`${clean} | ${item.cluster}`);
        if (lines.length >= 1000) return lines.join("\n");
      }
    }
  }
  return lines.join("\n");
}

function downloadBlob(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    try {
      const s = localStorage.getItem("fm-oss-theme");
      if (s === "light" || s === "dark") return s;
    } catch {}
    return "dark";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute("content", theme);
    try {
      localStorage.setItem("fm-oss-theme", theme);
    } catch {}
  }, [theme]);

  const [activeTab, setActiveTab] = useState<TabId>("explainer");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [datasetPickerOpen, setDatasetPickerOpen] = useState(false);

  const [activeDatasetId, setActiveDatasetId] = useState<DatasetId>("ecommerce_sephora");
  const [channelFilter, setChannelFilter] = useState<ChannelId | "all">("all");
  const [clusterFilter, setClusterFilter] = useState<string>("all");
  const [matrixSearch, setMatrixSearch] = useState("");
  const [inspectedRow, setInspectedRow] = useState<ProbeResultRow | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Ephemeral Zero-Storage BYOK Keys (held strictly in browser RAM)
  const [openaiKey, setOpenaiKey] = useState("");
  const [geminiKey, setGeminiKey] = useState("");
  const [localFallbackKeys, setLocalFallbackKeys] = useState<{ openai: boolean; gemini: boolean }>({
    openai: false,
    gemini: false,
  });
  const [keyStatus, setKeyStatus] = useState<{
    openai?: "verified" | "checking" | "error";
    gemini?: "verified" | "checking" | "error";
  }>({});
  const [bannerMsg, setBannerMsg] = useState<{ tone: "success" | "danger"; text: string } | null>(
    null
  );

  // Live 1,000-Keyword BYOK Runner State
  const [runnerBrand, setRunnerBrand] = useState("Stripe");
  const [runnerDomain, setRunnerDomain] = useState("stripe.com");
  const [runnerAliases, setRunnerAliases] = useState("Stripe Billing, Stripe Connect");
  const [runnerCountry, setRunnerCountry] = useState("United States");
  const [runnerLanguage, setRunnerLanguage] = useState("English");
  const [runnerChannels, setRunnerChannels] = useState<ChannelId[]>([
    "chatgpt_app",
    "gemini_app",
    "ai_overviews",
  ]);
  const [runnerConcurrency, setRunnerConcurrency] = useState<number>(6);
  const [runnerKeywordsText, setRunnerKeywordsText] = useState(() =>
    getPresetKeywordsWithClusters("fintech_stripe")
      .map((x) => `${x.keyword} | ${x.cluster}`)
      .join("\n")
  );

  const [customCheckpoint, setCustomCheckpoint] = useState<CustomRunCheckpoint | null>(null);
  const [gtPayload, setGtPayload] = useState<GroundTruthBenchmarkPayload | null>(null);
  const [liveBenchmarks, setLiveBenchmarks] = useState<LiveBenchmarks900Payload | null>(null);
  const [isRunningLive, setIsRunningLive] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Check health, load 900 live API probes + 360-chat Ground-Truth payload & restore IndexedDB checkpoint
  useEffect(() => {
    void (async () => {
      try {
        const [healthResp, live900Resp, gtResp] = await Promise.all([
          fetch("/api/health"),
          fetch("/benchmarks-900-live.json"),
          fetch("/ground-truth-30.json"),
        ]);
        if (healthResp.ok) {
          const data = (await healthResp.json()) as {
            localFallbackConfigured?: { openai: boolean; gemini: boolean };
          };
          if (data.localFallbackConfigured) {
            setLocalFallbackKeys(data.localFallbackConfigured);
          }
        }
        if (live900Resp.ok) {
          const liveData = (await live900Resp.json()) as LiveBenchmarks900Payload;
          setLiveBenchmarks(liveData);
        }
        if (gtResp.ok) {
          const gtData = (await gtResp.json()) as GroundTruthBenchmarkPayload;
          setGtPayload(gtData);
        }
      } catch {}

      const cp = await loadCustomCheckpoint();
      if (cp && cp.rows.length > 0) {
        setCustomCheckpoint(cp);
      }
    })();
  }, []);

  const parsedRunnerKeywords = useMemo(
    () => parseKeywordLines(runnerKeywordsText),
    [runnerKeywordsText]
  );

  const liveCostEstimate = useMemo(
    () => estimateScanCost(Math.max(1, parsedRunnerKeywords.length), runnerChannels, 5000),
    [parsedRunnerKeywords.length, runnerChannels]
  );

  const activePreset = useMemo(
    () => BENCHMARK_PRESETS.find((p) => p.id === activeDatasetId) ?? null,
    [activeDatasetId]
  );

  const activeBrandMeta = useMemo(() => {
    if (activeDatasetId === "custom_live" && customCheckpoint) {
      return {
        label: `Custom Live Run · ${customCheckpoint.brandName}`,
        brandName: customCheckpoint.brandName,
        targetDomain: customCheckpoint.targetDomain,
        country: customCheckpoint.country,
        description: `${customCheckpoint.keywords.length.toLocaleString("en-US")} custom keywords stored locally in browser IndexedDB.`,
        isCustom: true,
      };
    }
    const p = activePreset ?? BENCHMARK_PRESETS[0]!;
    return {
      label: p.shortLabel,
      brandName: p.brandName,
      targetDomain: p.targetDomain,
      country: p.country,
      description: p.description,
      isCustom: false,
    };
  }, [activeDatasetId, activePreset, customCheckpoint]);

  const activeRows = useMemo<ProbeResultRow[]>(() => {
    if (activeDatasetId === "custom_live" && customCheckpoint) {
      return customCheckpoint.rows;
    }
    const pId = activePreset ? activePreset.id : "ecommerce_sephora";
    if (liveBenchmarks && liveBenchmarks.presets[pId]?.length) {
      return hydrateLivePresetRows(pId, liveBenchmarks);
    }
    return getPresetBenchmarkRows(pId);
  }, [activeDatasetId, activePreset, customCheckpoint, liveBenchmarks]);

  const availableClusters = useMemo(() => {
    const counts = new Map<string, Set<string>>();
    for (const r of activeRows) {
      if (!counts.has(r.cluster)) counts.set(r.cluster, new Set());
      counts.get(r.cluster)!.add(r.keyword.toLowerCase());
    }
    return Array.from(counts.entries()).map(([name, set]) => ({
      name,
      keywordCount: set.size,
    }));
  }, [activeRows]);

  const aggregated = useMemo(
    () =>
      aggregateProbeResults(
        activeRows,
        activeBrandMeta.targetDomain,
        channelFilter,
        clusterFilter
      ),
    [activeRows, activeBrandMeta.targetDomain, channelFilter, clusterFilter]
  );

  const searchedMatrixRows = useMemo(() => {
    if (!matrixSearch.trim()) return aggregated.filteredRows;
    const q = matrixSearch.toLowerCase();
    return aggregated.filteredRows.filter(
      (r) =>
        r.keyword.toLowerCase().includes(q) ||
        r.cluster.toLowerCase().includes(q) ||
        r.rawText.toLowerCase().includes(q)
    );
  }, [aggregated.filteredRows, matrixSearch]);

  function copySnippet(id: string, value: string) {
    void navigator.clipboard.writeText(value);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  }

  function handleLoadPresetIntoRunner(presetId: BenchmarkPresetSpec["id"], scale1000 = false) {
    const p = BENCHMARK_PRESETS.find((x) => x.id === presetId) ?? BENCHMARK_PRESETS[0]!;
    setRunnerBrand(p.brandName);
    setRunnerDomain(p.targetDomain);
    setRunnerAliases(p.ownedAliases.join(", "));
    setRunnerCountry(p.country);
    setRunnerLanguage(p.language);
    if (scale1000) {
      setRunnerKeywordsText(buildThousandKeywordScaleList(presetId));
    } else {
      setRunnerKeywordsText(
        getPresetKeywordsWithClusters(presetId)
          .map((x) => `${x.keyword} | ${x.cluster}`)
          .join("\n")
      );
    }
    setActiveTab("runner");
  }

  async function handleVerifyKey(provider: "openai" | "gemini") {
    setKeyStatus((prev) => ({ ...prev, [provider]: "checking" }));
    setBannerMsg(null);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (provider === "openai" && openaiKey.trim()) headers["X-OpenAI-Key"] = openaiKey.trim();
      if (provider === "gemini" && geminiKey.trim()) headers["X-Gemini-Key"] = geminiKey.trim();

      const resp = await fetch("/api/verify-key", {
        method: "POST",
        headers,
        body: JSON.stringify({ provider }),
      });
      const data = (await resp.json()) as { ok?: boolean; error?: string };
      if (!resp.ok || !data.ok) {
        setKeyStatus((prev) => ({ ...prev, [provider]: "error" }));
        setBannerMsg({
          tone: "danger",
          text: data.error ?? `Failed to verify ${provider.toUpperCase()} key.`,
        });
      } else {
        setKeyStatus((prev) => ({ ...prev, [provider]: "verified" }));
        setBannerMsg({
          tone: "success",
          text: `${
            provider === "openai" ? "OpenAI (GPT-6.2 Sol)" : "Google Gemini (Gemini 4 Carbon & Hydrogen)"
          } key verified in RAM — zero server storage.`,
        });
      }
    } catch {
      setKeyStatus((prev) => ({ ...prev, [provider]: "error" }));
    }
  }

  function toggleRunnerChannel(ch: ChannelId) {
    setRunnerChannels((prev) =>
      prev.includes(ch) ? prev.filter((x) => x !== ch) : [...prev, ch]
    );
  }

  const runLiveWorkerPool = useCallback(
    async (resumeExisting: boolean) => {
      const kwList = resumeExisting && customCheckpoint ? customCheckpoint.keywords : parsedRunnerKeywords;
      const chList = resumeExisting && customCheckpoint ? customCheckpoint.channels : runnerChannels;
      const brand = (resumeExisting && customCheckpoint ? customCheckpoint.brandName : runnerBrand).trim();
      const domain = (resumeExisting && customCheckpoint ? customCheckpoint.targetDomain : runnerDomain).trim();
      const aliases =
        resumeExisting && customCheckpoint
          ? customCheckpoint.ownedAliases
          : runnerAliases
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
      const country = (resumeExisting && customCheckpoint ? customCheckpoint.country : runnerCountry).trim();
      const language = (resumeExisting && customCheckpoint ? customCheckpoint.language : runnerLanguage).trim();

      if (!brand || !domain || kwList.length === 0 || chList.length === 0) {
        setBannerMsg({
          tone: "danger",
          text: "Please enter a Brand Name, Target Domain, at least 1 keyword, and 1 AI surface.",
        });
        return;
      }

      const needsOpenAi = chList.includes("chatgpt_app");
      const needsGemini = chList.includes("gemini_app") || chList.includes("ai_overviews");

      if (needsOpenAi && !openaiKey.trim() && !localFallbackKeys.openai) {
        setBannerMsg({
          tone: "danger",
          text: "Paste your OpenAI API key in RAM (or uncheck ChatGPT App to run Gemini-only).",
        });
        setActiveTab("runner");
        return;
      }
      if (needsGemini && !geminiKey.trim() && !localFallbackKeys.gemini) {
        setBannerMsg({
          tone: "danger",
          text: "Paste your Google Gemini API key in RAM (or uncheck Gemini surfaces).",
        });
        setActiveTab("runner");
        return;
      }

      const existingRows = resumeExisting && customCheckpoint ? [...customCheckpoint.rows] : [];
      const completedMap = new Map<string, ProbeResultRow>();
      for (const r of existingRows) {
        if (r.status === "completed") completedMap.set(r.id, r);
      }

      const pendingTasks: Array<{ keyword: string; cluster: string; channelId: ChannelId }> = [];
      let geminiIndex = 0;

      for (const item of kwList) {
        for (const chId of chList) {
          const taskId = `${chId}:${item.keyword.toLowerCase()}`;
          if (!completedMap.has(taskId)) {
            pendingTasks.push({ keyword: item.keyword, cluster: item.cluster, channelId: chId });
          }
        }
      }

      const initialCp: CustomRunCheckpoint = {
        id: "active_custom_run",
        brandName: brand,
        targetDomain: domain,
        ownedAliases: aliases,
        country,
        language,
        channels: chList,
        keywords: kwList,
        rows: Array.from(completedMap.values()),
        updatedAt: new Date().toISOString(),
      };
      setCustomCheckpoint(initialCp);
      await saveCustomCheckpoint(initialCp);
      setActiveDatasetId("custom_live");
      setClusterFilter("all");

      if (pendingTasks.length === 0) {
        setBannerMsg({ tone: "success", text: "All probes in this checkpoint are already completed." });
        return;
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsRunningLive(true);
      setBannerMsg(null);

      const rowsBuffer = new Map<string, ProbeResultRow>(completedMap);
      let cursor = 0;
      let sinceLastSave = 0;

      const persistSnapshot = async () => {
        const snap: CustomRunCheckpoint = {
          ...initialCp,
          rows: Array.from(rowsBuffer.values()),
          updatedAt: new Date().toISOString(),
        };
        setCustomCheckpoint(snap);
        await saveCustomCheckpoint(snap);
      };

      const workerLoop = async () => {
        while (!controller.signal.aborted) {
          const idx = cursor++;
          if (idx >= pendingTasks.length) break;
          const task = pendingTasks[idx]!;
          const isGeminiFree =
            CHANNEL_UI[task.channelId].provider === "gemini" ? ++geminiIndex <= 5000 : false;

          const headers: Record<string, string> = { "Content-Type": "application/json" };
          if (openaiKey.trim()) headers["X-OpenAI-Key"] = openaiKey.trim();
          if (geminiKey.trim()) headers["X-Gemini-Key"] = geminiKey.trim();

          let attempt = 0;
          let finalRow: ProbeResultRow | null = null;

          while (attempt < 3 && !controller.signal.aborted) {
            attempt++;
            try {
              const resp = await fetch("/api/probe", {
                method: "POST",
                headers,
                body: JSON.stringify({
                  keyword: task.keyword,
                  cluster: task.cluster,
                  channelId: task.channelId,
                  brandName: brand,
                  targetDomain: domain,
                  ownedAliases: aliases,
                  country,
                  language,
                  isGeminiSearchFree: isGeminiFree,
                }),
                signal: controller.signal,
              });

              const payload = (await resp.json()) as { row?: ProbeResultRow; error?: string };
              if (resp.status === 429 && attempt < 3) {
                await new Promise((r) => setTimeout(r, 1500 * attempt));
                continue;
              }
              if (payload.row) {
                finalRow = payload.row;
              }
              break;
            } catch (err) {
              if (controller.signal.aborted) break;
              if (attempt >= 3) {
                finalRow = {
                  id: `${task.channelId}:${task.keyword.toLowerCase()}`,
                  keyword: task.keyword,
                  cluster: task.cluster,
                  channel: task.channelId,
                  model: CHANNELS[task.channelId].model,
                  status: "failed",
                  intent: "UNKNOWN",
                  rawText: "",
                  angles: {},
                  entities: [],
                  fanoutQueries: [],
                  citedSources: [],
                  targetCommercialSov: 0,
                  targetAuthoritySov: 0,
                  aggregatorSov: 0,
                  inputTokens: 0,
                  cachedTokens: 0,
                  outputTokens: 0,
                  thoughtTokens: 0,
                  searchCalls: 0,
                  costUsd: 0,
                  latencyMs: 0,
                  errorMsg: err instanceof Error ? err.message : "Network error",
                };
              } else {
                await new Promise((r) => setTimeout(r, 1000 * attempt));
              }
            }
          }

          if (finalRow) {
            rowsBuffer.set(finalRow.id, finalRow);
            sinceLastSave++;
            if (sinceLastSave >= 3 || rowsBuffer.size === kwList.length * chList.length) {
              sinceLastSave = 0;
              await persistSnapshot();
            }
          }
        }
      };

      const poolSize = Math.max(1, Math.min(12, runnerConcurrency));
      await Promise.all(Array.from({ length: poolSize }, () => workerLoop()));
      await persistSnapshot();
      setIsRunningLive(false);
    },
    [
      customCheckpoint,
      geminiKey,
      localFallbackKeys.gemini,
      localFallbackKeys.openai,
      openaiKey,
      parsedRunnerKeywords,
      runnerAliases,
      runnerBrand,
      runnerChannels,
      runnerConcurrency,
      runnerCountry,
      runnerDomain,
      runnerLanguage,
    ]
  );

  function handlePauseLiveRun() {
    abortControllerRef.current?.abort();
    setIsRunningLive(false);
  }

  async function handleClearCustomRun() {
    abortControllerRef.current?.abort();
    setIsRunningLive(false);
    await clearCustomCheckpoint();
    setCustomCheckpoint(null);
    if (activeDatasetId === "custom_live") {
      setActiveDatasetId("ecommerce_sephora");
    }
  }

  function handleExportCsv() {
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

    const lines = aggregated.filteredRows.map((r) => {
      const topEnts = r.entities
        .slice(0, 5)
        .map((e) => `${e.name} (${e.overallSov}%)`)
        .join("; ");
      const cites = r.citedSources.map((c) => c.domain).join("; ");
      const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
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

    downloadBlob(
      `fullmention-${activeBrandMeta.targetDomain}-benchmark.csv`,
      [header, ...lines].join("\n"),
      "text/csv;charset=utf-8"
    );
  }

  function handleExportJson() {
    downloadBlob(
      `fullmention-${activeBrandMeta.targetDomain}-benchmark.json`,
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          targetBrand: activeBrandMeta.brandName,
          targetDomain: activeBrandMeta.targetDomain,
          kpis: aggregated.kpis,
          commercialLeaderboard: aggregated.commercialLeaderboard.slice(0, 25),
          citationOpportunities: aggregated.citationOpportunities,
          rows: aggregated.filteredRows,
        },
        null,
        2
      ),
      "application/json"
    );
  }

  const customProgress = useMemo(() => {
    if (!customCheckpoint) return null;
    const total = customCheckpoint.keywords.length * customCheckpoint.channels.length;
    const done = customCheckpoint.rows.filter((r) => r.status === "completed").length;
    const failed = customCheckpoint.rows.filter((r) => r.status === "failed").length;
    const pct = total > 0 ? Math.round(((done + failed) / total) * 100) : 0;
    return { total, done, failed, pct };
  }, [customCheckpoint]);

  const hasRamKey =
    Boolean(openaiKey.trim() || geminiKey.trim()) ||
    localFallbackKeys.openai ||
    localFallbackKeys.gemini;

  const navItems: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard; badge?: string }> = [
    { id: "explainer", label: "Start Here · Visual Guide", icon: Sparkles },
    { id: "overview", label: "Token Benchmark & SoV", icon: LayoutDashboard },
    { id: "ground_truth", label: "Real Chats Proof", icon: FlaskConical, badge: "360" },
    {
      id: "matrix",
      label: "Raw Codebook Matrix",
      icon: Code2,
      badge: String(aggregated.filteredRows.length),
    },
    { id: "runner", label: "Live 1,000-Kw BYOK", icon: Zap },
    { id: "architecture", label: "System Prompt & CLI", icon: Cpu },
  ];

  return (
    <div
      className="min-h-screen flex flex-col lg:flex-row"
      style={{ backgroundColor: "var(--bg-app)", color: "var(--text-primary)" }}
    >
      {/* Mobile Header */}
      <header
        className="lg:hidden flex items-center justify-between px-4 py-3 border-b sticky top-0 z-30"
        style={{ backgroundColor: "var(--bg-sidebar)", borderColor: "var(--border-subtle)" }}
      >
        <BrandLogo size={19} activePulse={isRunningLive} badgeText="OSS" />
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            className="p-1.5 rounded-lg cursor-pointer"
            style={{ backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }}
            aria-label="Toggle color theme"
          >
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="p-2 rounded-lg cursor-pointer"
            style={{ backgroundColor: "var(--bg-elevated)" }}
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      {/* Left Sidebar */}
      <aside
        className={`${
          mobileMenuOpen ? "flex" : "hidden"
        } lg:flex flex-col w-full lg:w-72 shrink-0 border-r lg:sticky lg:top-0 lg:h-screen z-30`}
        style={{ backgroundColor: "var(--bg-sidebar)", borderColor: "var(--border-subtle)" }}
      >
        <div className="px-4 pt-4 pb-2.5 hidden lg:flex items-center justify-between gap-2">
          <BrandLogo size={19} activePulse={isRunningLive} badgeText="OSS" />
          <button
            type="button"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            className="p-1.5 rounded-lg border cursor-pointer shrink-0"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-secondary)",
            }}
            title="Toggle Dark / Light Mode"
          >
            {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>

        {/* Benchmark Dataset / Preset Switcher Popover */}
        <div className="px-4 py-2.5 relative">
          <div
            className="text-[10px] font-bold uppercase tracking-wider mb-1.5 px-1"
            style={{ color: "var(--text-muted)" }}
          >
            Active Benchmark Group
          </div>
          <button
            type="button"
            onClick={() => setDatasetPickerOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="min-w-0">
              <div
                className="text-xs font-extrabold truncate"
                style={{ color: "var(--text-primary)" }}
              >
                {activeBrandMeta.label}
              </div>
              <div className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                {activeBrandMeta.targetDomain} · {aggregated.kpis.uniqueKeywords} kws ·{" "}
                {aggregated.kpis.evaluatedBuyerPrompts.toLocaleString("en-US")} prompts
              </div>
            </div>
            <ChevronDown size={15} className="shrink-0" style={{ color: "var(--text-muted)" }} />
          </button>

          {datasetPickerOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setDatasetPickerOpen(false)} />
              <div
                className="absolute left-4 right-4 top-full mt-1 z-50 rounded-2xl border p-2 shadow-2xl"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-strong)",
                }}
              >
                <div
                  className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider"
                  style={{ color: "var(--text-muted)" }}
                >
                  3 × 100-Keyword Live API Benchmarks
                </div>
                <div className="flex flex-col gap-0.5">
                  {BENCHMARK_PRESETS.map((p) => {
                    const selected = activeDatasetId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setActiveDatasetId(p.id);
                          setClusterFilter("all");
                          setDatasetPickerOpen(false);
                        }}
                        className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left cursor-pointer"
                        style={{
                          backgroundColor: selected ? "var(--accent-soft)" : "transparent",
                        }}
                      >
                        <div className="min-w-0">
                          <div
                            className="text-xs font-bold truncate"
                            style={{ color: selected ? "var(--accent)" : "var(--text-primary)" }}
                          >
                            {p.shortLabel}
                          </div>
                          <div className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                            {p.targetDomain} · 300 probes · 1,200 prompts
                          </div>
                        </div>
                        {selected && <Check size={14} style={{ color: "var(--accent)" }} />}
                      </button>
                    );
                  })}
                </div>

                {customCheckpoint && (
                  <div
                    className="border-t mt-1.5 pt-1.5"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDatasetId("custom_live");
                        setClusterFilter("all");
                        setDatasetPickerOpen(false);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left cursor-pointer"
                      style={{
                        backgroundColor:
                          activeDatasetId === "custom_live" ? "var(--accent-soft)" : "transparent",
                      }}
                    >
                      <div className="min-w-0">
                        <div
                          className="text-xs font-bold truncate"
                          style={{ color: "var(--success)" }}
                        >
                          Custom BYOK · {customCheckpoint.brandName}
                        </div>
                        <div className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                          {customCheckpoint.targetDomain} · {customCheckpoint.keywords.length} kws
                        </div>
                      </div>
                      {activeDatasetId === "custom_live" && (
                        <Check size={14} style={{ color: "var(--success)" }} />
                      )}
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-2 flex flex-col gap-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer text-left"
                style={{
                  backgroundColor: isActive ? "var(--accent-soft)" : "transparent",
                  color: isActive ? "var(--accent)" : "var(--text-secondary)",
                }}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon size={17} className="shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className="rounded-full px-2 py-0.5 font-mono text-[11px] font-bold shrink-0"
                    style={{
                      backgroundColor: isActive ? "var(--bg-surface)" : "var(--bg-elevated)",
                      color: isActive ? "var(--accent)" : "var(--text-muted)",
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Zero-Storage BYOK Trust Card & MIT Footer */}
        <div
          className="p-4 border-t flex flex-col gap-3"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div
            onClick={() => setActiveTab("runner")}
            className="rounded-xl p-3 border cursor-pointer transition-colors"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex items-center justify-between gap-2 text-xs mb-1">
              <span
                className="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap"
                style={{ color: "var(--text-secondary)" }}
              >
                <KeyRound size={13} className="shrink-0" style={{ color: "var(--accent)" }} />
                BYOK RAM Mode
              </span>
              <StatusBadge tone={hasRamKey ? "success" : "neutral"}>
                {hasRamKey ? "Key in RAM" : "Demo Mode"}
              </StatusBadge>
            </div>
            <div className="text-[11px] leading-snug" style={{ color: "var(--text-muted)" }}>
              0 server DBs · Keys stay in browser RAM. Run 1 to 1,000+ keywords live.
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 px-1 text-[11px]">
            <span className="font-semibold" style={{ color: "var(--text-muted)" }}>
              MIT Open-Source PoC
            </span>
            <a
              href="https://fullmention.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-bold no-underline hover:underline"
              style={{ color: "var(--accent)" }}
            >
              fullmention.com <ExternalLink size={11} />
            </a>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
        {/* Live Progress Banner when running 1..1,000 keywords */}
        {(isRunningLive || (customProgress && activeDatasetId === "custom_live" && customProgress.pct < 100)) &&
          customProgress && (
            <div
              className="mb-6 rounded-2xl p-4 border"
              style={{
                backgroundColor: "var(--accent-soft)",
                borderColor: "var(--accent)",
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-2.5 text-sm font-bold">
                  {isRunningLive ? (
                    <Loader2 size={16} className="animate-spin" style={{ color: "var(--accent)" }} />
                  ) : (
                    <Pause size={16} style={{ color: "var(--warning)" }} />
                  )}
                  <span>
                    {isRunningLive ? "Live Grounded BYOK Worker-Pool Running" : "Checkpoint Paused in IndexedDB"}{" "}
                    ({customProgress.done}/{customProgress.total} surface probes ·{" "}
                    {(customProgress.done * 4).toLocaleString("en-US")} buyer prompts evaluated)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {isRunningLive ? (
                    <button
                      type="button"
                      onClick={handlePauseLiveRun}
                      className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <Pause size={12} /> Pause
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void runLiveWorkerPool(true)}
                      className="inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold text-white cursor-pointer"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      <Play size={12} /> Resume
                    </button>
                  )}
                  <span className="font-mono text-xs font-bold" style={{ color: "var(--accent)" }}>
                    {customProgress.pct}%
                  </span>
                </div>
              </div>
              <div
                className="w-full h-2 rounded-full overflow-hidden"
                style={{ backgroundColor: "var(--bg-surface)" }}
              >
                <div
                  className="h-full transition-all duration-300 rounded-full"
                  style={{
                    width: `${Math.max(4, customProgress.pct)}%`,
                    backgroundColor: "var(--accent)",
                  }}
                />
              </div>
            </div>
          )}

        {bannerMsg && (
          <div
            className="mb-5 flex items-center justify-between rounded-2xl border px-4 py-3 text-xs font-semibold"
            style={{
              backgroundColor:
                bannerMsg.tone === "danger" ? "var(--danger-soft)" : "var(--success-soft)",
              borderColor: bannerMsg.tone === "danger" ? "var(--danger)" : "var(--success)",
              color: bannerMsg.tone === "danger" ? "var(--danger)" : "var(--success)",
            }}
          >
            <span>{bannerMsg.text}</span>
            <button type="button" onClick={() => setBannerMsg(null)} className="cursor-pointer">
              <X size={15} />
            </button>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 0 (DEFAULT LANDING): KID-SIMPLE INTERACTIVE VISUAL EXPLAINER  */}
        {/* ================================================================= */}
        {activeTab === "explainer" && (
          <VisualExplainerPage onNavigate={(tab) => setActiveTab(tab)} />
        )}

        {/* ================================================================= */}
        {/* TAB 1: TOKEN BENCHMARK & SHARE OF VOICE                           */}
        {/* ================================================================= */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold tracking-tight m-0">
                    Grounded AI Share of Voice &amp; Token Benchmark
                  </h1>
                  <StatusBadge tone="success">
                    {activeBrandMeta.isCustom
                      ? "Live BYOK Checkpoint"
                      : liveBenchmarks
                      ? `Live API Data · 300 Real Calls (${liveBenchmarks.capturedAt})`
                      : "100-Kw Benchmark"}
                  </StatusBadge>
                </div>
                <p className="text-sm mt-1 m-0" style={{ color: "var(--text-muted)" }}>
                  Target:{" "}
                  <strong style={{ color: "var(--text-primary)" }}>
                    {activeBrandMeta.brandName}
                  </strong>{" "}
                  ({activeBrandMeta.targetDomain}) · {activeBrandMeta.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (aggregated.filteredRows[0]) setInspectedRow(aggregated.filteredRows[0]);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                >
                  <Eye size={14} style={{ color: "var(--accent)" }} />
                  Inspect Raw 6-Line Output
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <Download size={13} /> CSV
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <Download size={13} /> JSON
                </button>
              </div>
            </div>

            {/* Hero 95% Token-Savings Side-by-Side Proof Card */}
            <SurfaceCard highlight className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <Sparkles size={18} style={{ color: "var(--accent)" }} />
                  <div>
                    <h2 className="text-sm font-extrabold uppercase tracking-wider m-0">
                      Proof of Concept · Token &amp; Cost Compression Scoreboard
                    </h2>
                    <p className="text-xs m-0 mt-0.5" style={{ color: "var(--text-muted)" }}>
                      Evaluating{" "}
                      <strong style={{ color: "var(--text-primary)" }}>
                        {aggregated.kpis.evaluatedBuyerPrompts.toLocaleString("en-US")} grounded buyer prompts
                      </strong>{" "}
                      ({aggregated.kpis.uniqueKeywords} keywords × 4 buyer angles across{" "}
                      {channelFilter === "all" ? "3 consumer AI surfaces" : CHANNEL_UI[channelFilter].label})
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <SavingsPill text={`${aggregated.kpis.tokenReductionPercent}% Fewer Output Tokens`} />
                  <SavingsPill text={`${aggregated.kpis.costSavingsPercent}% Lower Cost`} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div
                  className="rounded-xl border p-4"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold" style={{ color: "var(--text-muted)" }}>
                      Traditional Verbose AI Tracking (4 Full-Text Calls / Keyword)
                    </span>
                    <StatusBadge tone="danger">Naive Baseline</StatusBadge>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="text-xl font-extrabold font-mono" style={{ color: "var(--text-secondary)" }}>
                      ${aggregated.kpis.naiveSpendUsd.toFixed(2)}
                    </span>
                    <span className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                      {aggregated.kpis.evaluatedBuyerPrompts.toLocaleString("en-US")} API calls · ~
                      {aggregated.kpis.naiveOutputTokens.toLocaleString("en-US")} output tok
                    </span>
                  </div>
                  <div
                    className="mt-2.5 h-2 w-full rounded-full"
                    style={{ backgroundColor: "var(--danger-soft)" }}
                  >
                    <div
                      className="h-full w-full rounded-full"
                      style={{ backgroundColor: "var(--danger)" }}
                    />
                  </div>
                </div>

                <div
                  className="rounded-xl border p-4"
                  style={{
                    backgroundColor: "var(--accent-soft)",
                    borderColor: "var(--accent)",
                  }}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold" style={{ color: "var(--text-primary)" }}>
                      FullMention 4-in-1 ID-Codebook + Prefix Cache + 0-Tok Citations
                    </span>
                    <StatusBadge tone="success">Open-Source PoC</StatusBadge>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="text-xl font-extrabold font-mono" style={{ color: "var(--accent)" }}>
                      ${aggregated.kpis.actualSpendUsd.toFixed(3)}
                    </span>
                    <span className="font-mono text-xs" style={{ color: "var(--text-secondary)" }}>
                      {aggregated.kpis.completedProbes.toLocaleString("en-US")} grounded calls ·{" "}
                      {(
                        aggregated.kpis.totalOutputTokens + aggregated.kpis.totalThoughtTokens
                      ).toLocaleString("en-US")}{" "}
                      out+thought tok
                    </span>
                  </div>
                  <div
                    className="mt-2.5 h-2 w-full rounded-full overflow-hidden"
                    style={{ backgroundColor: "var(--bg-surface)" }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(
                          3,
                          100 - aggregated.kpis.tokenReductionPercent
                        )}%`,
                        backgroundColor: "var(--success)",
                      }}
                    />
                  </div>
                </div>
              </div>
            </SurfaceCard>

            {/* Single-Row Sticky FilterBar */}
            <div
              className="sticky top-3 z-20 rounded-2xl p-2.5 border backdrop-blur-xl shadow-md flex flex-wrap items-center justify-between gap-2.5"
              style={{
                backgroundColor: "color-mix(in srgb, var(--bg-surface) 96%, transparent)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <SegmentedGroup
                value={channelFilter}
                onChange={setChannelFilter}
                options={[
                  { value: "all", label: "All AI Surfaces" },
                  { value: "chatgpt_app", label: "ChatGPT App" },
                  { value: "gemini_app", label: "Gemini App" },
                  { value: "ai_overviews", label: "AI Overviews" },
                ]}
              />

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={clusterFilter}
                  onChange={(e) => setClusterFilter(e.target.value)}
                  className="rounded-xl border px-3 py-1.5 text-xs font-medium outline-none cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                  aria-label="Filter keyword cluster"
                >
                  <option value="all">
                    All Clusters ({availableClusters.reduce((a, c) => a + c.keywordCount, 0)} kws)
                  </option>
                  {availableClusters.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.keywordCount} kws)
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    if (activePreset) {
                      handleLoadPresetIntoRunner(activePreset.id, false);
                    } else {
                      setActiveTab("runner");
                    }
                  }}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold text-white shadow-sm whitespace-nowrap"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  <Zap size={13} />
                  Test up to 1,000 Kws Live (BYOK)
                </button>
              </div>
            </div>

            {/* 4 Aligned KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <KpiCard
                highlight
                label="Commercial SoV"
                icon={<Target size={16} />}
                value={`${aggregated.kpis.commercialSov.toFixed(1)}%`}
                subtitle={`${aggregated.kpis.keywordCoveragePercent}% of ${aggregated.kpis.uniqueKeywords} topics covered`}
              />
              <KpiCard
                label="Authority SoV (#S)"
                icon={<ShieldCheck size={16} />}
                value={`${aggregated.kpis.authoritySov.toFixed(1)}%`}
                subtitle="Editorial & standards share"
              />
              <KpiCard
                label="Portal Share (#M)"
                icon={<Activity size={16} />}
                value={`${aggregated.kpis.aggregatorSov.toFixed(1)}%`}
                subtitle="Portals (G2, Reddit, Amazon)"
              />
              <KpiCard
                label="Tokens / Prompt"
                icon={<Coins size={16} />}
                value={`${aggregated.kpis.avgOutputTokensPerPrompt} tok`}
                badge={<SavingsPill text={`~${aggregated.kpis.avgOutputTokensPerProbe}/call`} />}
                subtitle={`$${aggregated.kpis.actualSpendUsd.toFixed(3)} total BYOK spend`}
              />
            </div>

            {/* 3 Consumer AI Surface Breakdown Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {aggregated.channelBreakdown.map((ch) => {
                const meta = CHANNEL_UI[ch.channelId];
                return (
                  <SurfaceCard key={ch.channelId}>
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                      <span className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                        {ch.model}
                      </span>
                    </div>
                    <div className="mt-4 flex items-baseline justify-between gap-3">
                      <div className="min-w-0">
                        <div
                          className="text-2xl font-extrabold"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {ch.commercialSov.toFixed(1)}%
                        </div>
                        <div
                          className="text-[11px] truncate"
                          style={{ color: "var(--text-muted)" }}
                        >
                          Commercial SoV · {ch.completedProbes * 4} prompts
                        </div>
                      </div>
                      <div className="text-right shrink-0 whitespace-nowrap">
                        <div
                          className="font-mono text-sm font-bold whitespace-nowrap"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {ch.avgOutputTokens} tok
                        </div>
                        <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                          ${ch.costUsd.toFixed(3)}
                        </div>
                      </div>
                    </div>
                    <div
                      className="mt-3 h-2 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: "var(--bg-elevated)" }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, ch.commercialSov * 2)}%`,
                          backgroundColor: "var(--accent)",
                        }}
                      />
                    </div>
                  </SurfaceCard>
                );
              })}
            </div>

            {/* Commercial Leaderboard + 0-Token Grounding Sources */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="mb-3">
                  <h3 className="text-base font-bold m-0">
                    Commercial Visibility Leaderboard (#B Brands &amp; #P Retailers/Providers)
                  </h3>
                  <p className="text-xs m-0 mt-0.5" style={{ color: "var(--text-muted)" }}>
                    Rank-decay calibrated Share of Voice across 4 buyer angles (A1..A4) per topic
                  </p>
                </div>

                <div className="data-table-region">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Entity &amp; Domain</th>
                        <th>Role</th>
                        <th style={{ textAlign: "right" }}>Presence</th>
                        <th style={{ textAlign: "right" }}>Share of Voice</th>
                      </tr>
                    </thead>
                    <tbody>
                      {aggregated.commercialLeaderboard.slice(0, 15).map((item, idx) => {
                        const rMeta = ROLE_UI[item.role];
                        return (
                          <tr
                            key={item.canonicalKey}
                            style={
                              item.isTarget ? { backgroundColor: "var(--accent-soft)" } : undefined
                            }
                          >
                            <td className="font-mono text-xs">{idx + 1}</td>
                            <td>
                              <div className="flex items-center gap-2">
                                <span
                                  className="font-bold"
                                  style={{ color: "var(--text-primary)" }}
                                >
                                  {item.name}
                                </span>
                                {item.isTarget && <StatusBadge tone="accent">Target</StatusBadge>}
                              </div>
                              {item.domain && (
                                <div
                                  className="font-mono text-[11px] truncate max-w-[180px]"
                                  style={{ color: "var(--text-muted)" }}
                                  title={item.domain}
                                >
                                  {item.domain}
                                </div>
                              )}
                            </td>
                            <td>
                              <StatusBadge tone={rMeta?.tone ?? "neutral"}>
                                {rMeta?.label ?? item.role}
                              </StatusBadge>
                            </td>
                            <td
                              className="font-mono text-xs whitespace-nowrap"
                              style={{ textAlign: "right" }}
                            >
                              {item.presencePercent}%
                            </td>
                            <td className="whitespace-nowrap" style={{ textAlign: "right" }}>
                              <div className="flex items-center justify-end gap-2">
                                <div
                                  className="hidden xl:block h-1.5 w-10 overflow-hidden rounded-full shrink-0"
                                  style={{ backgroundColor: "var(--bg-elevated)" }}
                                >
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${Math.min(100, item.sovPercent * 2.2)}%`,
                                      backgroundColor: item.isTarget
                                        ? "var(--accent)"
                                        : "var(--text-muted)",
                                    }}
                                  />
                                </div>
                                <span
                                  className="font-mono text-xs font-bold whitespace-nowrap"
                                  style={{
                                    color: item.isTarget ? "var(--accent)" : "var(--text-primary)",
                                  }}
                                >
                                  {item.sovPercent.toFixed(1)}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-6 lg:col-span-5">
                <SurfaceCard className="p-6">
                  <h3 className="text-base font-bold m-0">
                    0-Token Grounding Sources &amp; Citation Gaps
                  </h3>
                  <p className="mt-0.5 text-xs m-0" style={{ color: "var(--text-muted)" }}>
                    Extracted directly from native provider grounding metadata (0 output tokens used)
                  </p>

                  <div className="mt-4 space-y-2.5">
                    {aggregated.citationOpportunities.slice(0, 7).map((c) => (
                      <div
                        key={c.domain}
                        className="flex items-center justify-between rounded-xl border px-3.5 py-2.5"
                        style={{
                          backgroundColor: "var(--bg-elevated)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        <div className="min-w-0 flex-1 pr-3">
                          <div className="flex items-center gap-1.5">
                            <a
                              href={c.sampleUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="truncate text-xs font-bold hover:underline"
                              style={{ color: "var(--accent)" }}
                            >
                              {c.domain}
                            </a>
                            <ExternalLink size={11} style={{ color: "var(--text-muted)" }} />
                          </div>
                          <div
                            className="truncate text-[11px]"
                            style={{ color: "var(--text-muted)" }}
                          >
                            Topics: {c.sampleKeywords.join(", ")}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <StatusBadge tone="neutral">{c.totalCitations}x cited</StatusBadge>
                          {c.gapCitations > 0 && (
                            <div
                              className="mt-0.5 text-[10px] font-semibold"
                              style={{ color: "var(--warning)" }}
                            >
                              {c.gapCitations} gap probes
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </SurfaceCard>

                {aggregated.aggregatorLeaderboard.length > 0 && (
                  <SurfaceCard className="p-6">
                    <h3 className="text-sm font-bold m-0">
                      Top Review Portals &amp; Marketplaces (#M)
                    </h3>
                    <div className="mt-3 space-y-2">
                      {aggregated.aggregatorLeaderboard.slice(0, 5).map((m) => (
                        <div
                          key={m.canonicalKey}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="font-medium">
                            {m.name}{" "}
                            <span style={{ color: "var(--text-muted)" }}>
                              {m.domain ? `(${m.domain})` : ""}
                            </span>
                          </span>
                          <span className="font-mono font-bold" style={{ color: "var(--warning)" }}>
                            {m.presencePercent}% presence
                          </span>
                        </div>
                      ))}
                    </div>
                  </SurfaceCard>
                )}

                {aggregated.authorityLeaderboard.length > 0 && (
                  <SurfaceCard className="p-6">
                    <h3 className="text-sm font-bold m-0">
                      Top Editorial &amp; Standards Authorities (#S)
                    </h3>
                    <div className="mt-3 space-y-2">
                      {aggregated.authorityLeaderboard.slice(0, 5).map((a) => (
                        <div
                          key={a.canonicalKey}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="font-medium">
                            {a.name}{" "}
                            <span style={{ color: "var(--text-muted)" }}>
                              {a.domain ? `(${a.domain})` : ""}
                            </span>
                          </span>
                          <span className="font-mono font-bold" style={{ color: "var(--accent)" }}>
                            {a.sovPercent.toFixed(1)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </SurfaceCard>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2: EMPIRICAL GROUND-TRUTH VALIDATION (360 REAL CHATS)         */}
        {/* ================================================================= */}
        {activeTab === "ground_truth" && <GroundTruthPanel payload={gtPayload} />}

        {/* ================================================================= */}
        {/* TAB 3: RAW CODEBOOK MATRIX & INSPECTOR                            */}
        {/* ================================================================= */}
        {activeTab === "matrix" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold m-0">
                  Raw 6-Line ID-Codebook Matrix ({searchedMatrixRows.length} Probes)
                </h2>
                <p className="text-xs m-0 mt-1" style={{ color: "var(--text-muted)" }}>
                  Click any row to inspect the exact compressed 6-line LLM payload (~155 output tokens) vs. its 4 decoded buyer prompts.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: "var(--text-muted)" }}
                  />
                  <input
                    type="search"
                    value={matrixSearch}
                    onChange={(e) => setMatrixSearch(e.target.value)}
                    placeholder="Filter keywords or entities..."
                    className="rounded-xl border pl-8 pr-3 py-1.5 text-xs outline-none w-56"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
                <SegmentedGroup
                  value={channelFilter}
                  onChange={setChannelFilter}
                  options={[
                    { value: "all", label: "All" },
                    { value: "chatgpt_app", label: "ChatGPT" },
                    { value: "gemini_app", label: "Gemini" },
                    { value: "ai_overviews", label: "AI Overviews" },
                  ]}
                />
              </div>
            </div>

            <div className="data-table-region max-h-[72vh]">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Keyword &amp; Cluster</th>
                    <th>AI Surface</th>
                    <th>Raw 6-Line Codebook Output (Preview)</th>
                    <th style={{ textAlign: "right" }}>Target SoV</th>
                    <th style={{ textAlign: "right" }}>Out Tok / Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {searchedMatrixRows.slice(0, 300).map((row) => {
                    const cMeta = CHANNEL_UI[row.channel];
                    const compactLine = row.rawText.split("\n").slice(1, 3).join("  ·  ");
                    return (
                      <tr
                        key={row.id}
                        onClick={() => setInspectedRow(row)}
                        className="cursor-pointer"
                      >
                        <td>
                          <div className="font-bold text-xs" style={{ color: "var(--text-primary)" }}>
                            {row.keyword}
                          </div>
                          <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                            {row.cluster}
                          </div>
                        </td>
                        <td>
                          <StatusBadge tone={cMeta.tone}>{cMeta.label}</StatusBadge>
                        </td>
                        <td>
                          {row.status === "failed" ? (
                            <span className="text-xs" style={{ color: "var(--danger)" }}>
                              {row.errorMsg}
                            </span>
                          ) : (
                            <div
                              className="font-mono text-[11px] truncate max-w-[420px]"
                              style={{ color: "var(--accent)" }}
                            >
                              {compactLine}
                            </div>
                          )}
                        </td>
                        <td
                          className="font-mono text-xs font-bold whitespace-nowrap"
                          style={{ textAlign: "right", color: "var(--accent)" }}
                        >
                          {row.targetCommercialSov.toFixed(1)}%
                        </td>
                        <td
                          className="font-mono text-xs whitespace-nowrap"
                          style={{ textAlign: "right", color: "var(--text-muted)" }}
                        >
                          {row.outputTokens} tok · ${row.costUsd.toFixed(4)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 3: LIVE 1,000-KEYWORD ZERO-STORAGE BYOK RUNNER                */}
        {/* ================================================================= */}
        {activeTab === "runner" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              {/* Ephemeral RAM Keys Card */}
              <SurfaceCard className="p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold m-0">
                      1. Ephemeral BYOK API Keys (Browser RAM Only)
                    </h2>
                    <p className="text-xs m-0 mt-1" style={{ color: "var(--text-muted)" }}>
                      Keys are kept strictly in React memory for this tab, forwarded per single probe via{" "}
                      <code>X-OpenAI-Key</code> / <code>X-Gemini-Key</code>, and never written to any database, cookie, or server log.
                    </p>
                  </div>
                  <StatusBadge tone="success">Zero Server Storage</StatusBadge>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div
                    className="rounded-xl border p-3.5"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                      <span>OpenAI Key (GPT-6.2 Sol)</span>
                      {keyStatus.openai === "verified" || localFallbackKeys.openai ? (
                        <span className="text-[11px]" style={{ color: "var(--success)" }}>
                          Ready
                        </span>
                      ) : null}
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="password"
                        value={openaiKey}
                        onChange={(e) => setOpenaiKey(e.target.value)}
                        placeholder={localFallbackKeys.openai ? "Using local .dev.vars" : "sk-proj-..."}
                        className="min-w-0 flex-1 rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-subtle)",
                          color: "var(--text-primary)",
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => void handleVerifyKey("openai")}
                        className="shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        {keyStatus.openai === "checking" ? "..." : "Verify"}
                      </button>
                    </div>
                  </div>

                  <div
                    className="rounded-xl border p-3.5"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                      <span>Gemini Key (Carbon &amp; Hydrogen)</span>
                      {keyStatus.gemini === "verified" || localFallbackKeys.gemini ? (
                        <span className="text-[11px]" style={{ color: "var(--success)" }}>
                          Ready
                        </span>
                      ) : null}
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="password"
                        value={geminiKey}
                        onChange={(e) => setGeminiKey(e.target.value)}
                        placeholder={localFallbackKeys.gemini ? "Using local .dev.vars" : "AIzaSy..."}
                        className="min-w-0 flex-1 rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-subtle)",
                          color: "var(--text-primary)",
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => void handleVerifyKey("gemini")}
                        className="shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        {keyStatus.gemini === "checking" ? "..." : "Verify"}
                      </button>
                    </div>
                  </div>
                </div>
              </SurfaceCard>

              {/* Target Brand & 1..1,000+ Keyword Portfolio */}
              <SurfaceCard className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold m-0">
                      2. Target Brand &amp; Keyword Batch (1 to 2,500 Keywords)
                    </h2>
                    <p className="text-xs m-0 mt-0.5" style={{ color: "var(--text-muted)" }}>
                      Paste your own keywords (one per line, optional <code>keyword | cluster</code>) or load a 100-kw / 1,000-kw benchmark batch.
                    </p>
                  </div>
                  <StatusBadge tone="accent">
                    {parsedRunnerKeywords.length.toLocaleString("en-US")} unique keywords
                  </StatusBadge>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={runnerBrand}
                    onChange={(e) => setRunnerBrand(e.target.value)}
                    placeholder="Brand Name (e.g. Stripe)"
                    className="rounded-xl border px-3 py-2 text-xs outline-none"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }}
                  />
                  <input
                    type="text"
                    value={runnerDomain}
                    onChange={(e) => setRunnerDomain(e.target.value)}
                    placeholder="Domain (e.g. stripe.com)"
                    className="rounded-xl border px-3 py-2 text-xs outline-none"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }}
                  />
                  <input
                    type="text"
                    value={runnerAliases}
                    onChange={(e) => setRunnerAliases(e.target.value)}
                    placeholder="Sub-brands, comma-sep"
                    className="rounded-xl border px-3 py-2 text-xs outline-none"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={runnerCountry}
                    onChange={(e) => setRunnerCountry(e.target.value)}
                    placeholder="Target Country (e.g. United States)"
                    className="rounded-xl border px-3 py-2 text-xs outline-none"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }}
                  />
                  <input
                    type="text"
                    value={runnerLanguage}
                    onChange={(e) => setRunnerLanguage(e.target.value)}
                    placeholder="Language (e.g. English)"
                    className="rounded-xl border px-3 py-2 text-xs outline-none"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>

                {/* Quick Preset & 1,000-Keyword Scale Buttons */}
                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  {BENCHMARK_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleLoadPresetIntoRunner(p.id, false)}
                      className="rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      Load {p.brandName} (100)
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleLoadPresetIntoRunner("fintech_stripe", true)}
                    className="rounded-lg border px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                    style={{
                      backgroundColor: "var(--accent-soft)",
                      borderColor: "var(--accent)",
                      color: "var(--accent)",
                    }}
                  >
                    Generate 1,000-Keyword Scale Test
                  </button>
                </div>

                <textarea
                  value={runnerKeywordsText}
                  onChange={(e) => setRunnerKeywordsText(e.target.value)}
                  rows={10}
                  placeholder={"online payment gateway for startups | Payment Gateways\nusage based metered billing api | SaaS Billing"}
                  className="mt-3 w-full rounded-xl border p-3.5 font-mono text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                />
              </SurfaceCard>
            </div>

            {/* Right 5 cols: Surface Selection, Concurrency & Live Token Cost Calculator */}
            <div className="space-y-6 lg:col-span-5">
              <SurfaceCard highlight className="p-6">
                <h2 className="text-base font-bold m-0">
                  3. Parallel Worker-Pool &amp; Token Spend Preview
                </h2>
                <p className="mt-1 text-xs m-0" style={{ color: "var(--text-muted)" }}>
                  Your browser orchestrates parallel single-keyword requests and checkpoints every completed probe to <code>IndexedDB</code>.
                </p>

                <div className="mt-4 space-y-2">
                  {ALL_CHANNEL_IDS.map((chId) => {
                    const meta = CHANNEL_UI[chId];
                    const checked = runnerChannels.includes(chId);
                    return (
                      <div
                        key={chId}
                        onClick={() => toggleRunnerChannel(chId)}
                        className="flex cursor-pointer items-center justify-between rounded-xl border p-3 transition-all"
                        style={{
                          backgroundColor: checked ? "var(--accent-soft)" : "var(--bg-elevated)",
                          borderColor: checked ? "var(--accent)" : "var(--border-subtle)",
                          opacity: checked ? 1 : 0.7,
                        }}
                      >
                        <div>
                          <div className="flex items-center gap-2 text-xs font-bold">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {}}
                              className="accent-cyan-500"
                            />
                            {meta.label}
                          </div>
                          <div
                            className="mt-0.5 pl-5 font-mono text-[11px]"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {meta.model} + Live Web Grounding
                          </div>
                        </div>
                        <StatusBadge tone={meta.provider === "gemini" ? "success" : "neutral"}>
                          {meta.provider === "gemini" ? "5,000/mo Free Search" : "$0.01/search"}
                        </StatusBadge>
                      </div>
                    );
                  })}
                </div>

                {/* Parallelism Selector */}
                <div className="mt-4 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold" style={{ color: "var(--text-secondary)" }}>
                    Parallel Browser Workers
                  </span>
                  <SegmentedGroup
                    value={String(runnerConcurrency)}
                    onChange={(v) => setRunnerConcurrency(Number(v))}
                    options={[
                      { value: "3", label: "3x" },
                      { value: "6", label: "6x" },
                      { value: "10", label: "10x" },
                    ]}
                  />
                </div>

                {/* Live Cost Breakdown */}
                <div
                  className="mt-4 rounded-xl border p-4 text-xs"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div
                    className="flex items-center justify-between border-b pb-2.5"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <span style={{ color: "var(--text-muted)" }}>Simulated Buyer Prompts</span>
                    <span className="font-mono text-sm font-extrabold">
                      {liveCostEstimate.totalSimulatedBuyerPrompts.toLocaleString("en-US")}
                    </span>
                  </div>

                  <div className="mt-2.5 space-y-1.5" style={{ color: "var(--text-secondary)" }}>
                    <div className="flex justify-between">
                      <span>Grounded API Calls (4 prompts/call)</span>
                      <span className="font-mono font-bold">
                        {liveCostEstimate.totalApiCalls.toLocaleString("en-US")}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>
                        OpenAI ({liveCostEstimate.openaiCalls.toLocaleString("en-US")} calls)
                      </span>
                      <span className="font-mono">
                        $
                        {(
                          liveCostEstimate.openaiTokenCostUsd + liveCostEstimate.openaiSearchCostUsd
                        ).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>
                        Gemini 4 ({liveCostEstimate.geminiFreeSearchesCovered.toLocaleString("en-US")}{" "}
                        free groundings!)
                      </span>
                      <span className="font-mono">
                        $
                        {(
                          liveCostEstimate.geminiTokenCostUsd + liveCostEstimate.geminiSearchCostUsd
                        ).toFixed(2)}
                      </span>
                    </div>
                    <div
                      className="flex justify-between pt-2 text-sm font-extrabold"
                      style={{ color: "var(--accent)" }}
                    >
                      <span>Estimated Total BYOK Spend</span>
                      <span className="font-mono">
                        ${liveCostEstimate.totalEstimatedUsd.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div
                    className="mt-3 rounded-lg px-3 py-2 text-[11px]"
                    style={{ backgroundColor: "var(--success-soft)", color: "var(--success)" }}
                  >
                    Saves <strong>{liveCostEstimate.costSavingsPercent}%</strong> vs. traditional
                    verbose tracking ($
                    {liveCostEstimate.naiveFullVerboseEquivalentUsd.toLocaleString("en-US")}) &amp;
                    cuts output tokens by <strong>{liveCostEstimate.tokenSavingsPercent}%</strong>.
                  </div>
                </div>

                <div className="mt-5 space-y-2.5">
                  {isRunningLive ? (
                    <button
                      type="button"
                      onClick={handlePauseLiveRun}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-sm font-extrabold text-white"
                      style={{ backgroundColor: "var(--warning)" }}
                    >
                      <Pause size={16} />
                      Pause Worker-Pool (Saved in IndexedDB)
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void runLiveWorkerPool(false)}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-sm font-extrabold text-white shadow-sm"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      <Play size={16} />
                      Start Live BYOK Run ({parsedRunnerKeywords.length.toLocaleString("en-US")} Kws)
                    </button>
                  )}

                  {customCheckpoint && !isRunningLive && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void runLiveWorkerPool(true)}
                        className="flex-1 flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold"
                        style={{
                          backgroundColor: "var(--bg-elevated)",
                          borderColor: "var(--border-subtle)",
                          color: "var(--text-primary)",
                        }}
                      >
                        <Play size={13} style={{ color: "var(--success)" }} />
                        Resume Checkpoint ({customCheckpoint.rows.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleClearCustomRun()}
                        className="flex cursor-pointer items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold"
                        style={{
                          backgroundColor: "var(--bg-elevated)",
                          borderColor: "var(--border-subtle)",
                          color: "var(--danger)",
                        }}
                      >
                        <RotateCcw size={13} /> Reset
                      </button>
                    </div>
                  )}
                </div>
              </SurfaceCard>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 4: ARCHITECTURE & OPEN-SOURCE SYSTEM PROMPT                   */}
        {/* ================================================================= */}
        {activeTab === "architecture" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-extrabold m-0">
                How FullMention Cuts Grounded AI Tracking Tokens by ~95%
              </h2>
              <p className="text-sm m-0 mt-1" style={{ color: "var(--text-muted)" }}>
                Three composable engineering primitives anyone can verify and run in ~300 lines of TypeScript.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <SurfaceCard>
                <StatusBadge tone="accent">Pillar 1 · Output Compression</StatusBadge>
                <h3 className="text-base font-bold mt-3 mb-1.5">
                  4-in-1 Integer ID-Codebook (~155 Output Tokens)
                </h3>
                <p className="text-xs leading-relaxed m-0" style={{ color: "var(--text-secondary)" }}>
                  Instead of firing 4 separate conversational prompts (~3,400 verbose output tokens + 4 paid search tool calls), the model performs <strong>one</strong> live web search, defines entities once in <code>D:1=Name@domain#ROLE</code>, and ranks 4 buyer personas (<code>A1..A4</code>) using integer pointers (<code>1&gt;3&gt;2&gt;5</code>).
                </p>
              </SurfaceCard>

              <SurfaceCard>
                <StatusBadge tone="success">Pillar 2 · Input Prefix Caching</StatusBadge>
                <h3 className="text-base font-bold mt-3 mb-1.5">
                  &gt;1,024-Token Locked Static System Prefix
                </h3>
                <p className="text-xs leading-relaxed m-0" style={{ color: "var(--text-secondary)" }}>
                  All rules and neutral format examples sit in an immutable &gt;1,350-token developer prefix with a deterministic <code>prompt_cache_key</code>, triggering 90–95% cached input discounts on OpenAI <code>gpt-6.2-sol</code> and Google <code>Gemini 4</code>.
                </p>
              </SurfaceCard>

              <SurfaceCard>
                <StatusBadge tone="warning">Pillar 3 · 0-Token Citations</StatusBadge>
                <h3 className="text-base font-bold mt-3 mb-1.5">
                  Native Grounding Metadata Extraction
                </h3>
                <p className="text-xs leading-relaxed m-0" style={{ color: "var(--text-secondary)" }}>
                  Asking an LLM to write out cited URLs wastes hundreds of expensive output tokens and invites hallucinated links. FullMention forbids URLs in text output and harvests real visited URLs &amp; fan-out queries straight from <code>web_search_call</code> and <code>groundingMetadata</code> for <strong>0 output tokens</strong>.
                </p>
              </SurfaceCard>
            </div>

            <SurfaceCard className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Terminal size={17} style={{ color: "var(--accent)" }} />
                  <h3 className="text-base font-bold m-0">
                    Self-Host or Deploy to Cloudflare Free Tier in 30 Seconds
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copySnippet(
                      "cli",
                      "git clone https://github.com/riisager/fullmention-token-saver.git\ncd fullmention-token-saver && npm install\nnpm run dev"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <Copy size={12} />
                  {copiedId === "cli" ? "Copied!" : "Copy Commands"}
                </button>
              </div>
              <pre
                className="mt-3 overflow-x-auto rounded-xl border p-4 font-mono text-xs leading-relaxed"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--success)",
                }}
              >
{`git clone https://github.com/riisager/fullmention-token-saver.git
cd fullmention-token-saver && npm install
npm run dev      # Local Vite + Cloudflare Worker sandbox
npm run deploy   # Zero-DB deploy to any free Cloudflare Workers account`}
              </pre>
            </SurfaceCard>

            <SurfaceCard className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold m-0">
                    Full Universal Grounded Codebook v5 System Prompt (&gt;1,350 Tokens)
                  </h3>
                  <p className="text-xs m-0 mt-0.5" style={{ color: "var(--text-muted)" }}>
                    Auditable source from <code>src/shared/prompt.ts</code> — zero brand priming bias.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copySnippet("prompt", UNIVERSAL_GROUNDED_CODEBOOK_PROMPT)}
                  className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <Copy size={12} />
                  {copiedId === "prompt" ? "Copied!" : "Copy Full Prompt"}
                </button>
              </div>
              <pre
                className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap rounded-xl border p-4 font-mono text-[11px] leading-relaxed"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                {UNIVERSAL_GROUNDED_CODEBOOK_PROMPT}
              </pre>
            </SurfaceCard>
          </div>
        )}
      </main>

      {/* =================================================================== */}
      {/* SLIDE-OVER DRAWER: RAW 6-LINE CODEBOOK & DECODED ANGLES INSPECTOR   */}
      {/* =================================================================== */}
      <SlideOverDrawer
        open={Boolean(inspectedRow)}
        onClose={() => setInspectedRow(null)}
        title={inspectedRow ? inspectedRow.keyword : ""}
        subtitle={
          inspectedRow ? (
            <span>
              {CHANNEL_UI[inspectedRow.channel].label} ({inspectedRow.model}) · Cluster:{" "}
              {inspectedRow.cluster} · Target SoV:{" "}
              <strong style={{ color: "var(--accent)" }}>
                {inspectedRow.targetCommercialSov.toFixed(1)}%
              </strong>
            </span>
          ) : undefined
        }
      >
        {inspectedRow && (
          <div className="space-y-6">
            {/* Raw 6-Line Codebook Payload + Exact Token Economics */}
            <div
              className="rounded-2xl border p-4"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--accent)",
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
                  Raw 6-Line LLM Output ({inspectedRow.outputTokens} Output Tokens)
                </span>
                <div className="flex items-center gap-2">
                  <SavingsPill text="vs. ~3,400 Naive Tokens (-95%)" />
                  <button
                    type="button"
                    onClick={() => copySnippet("rawRow", inspectedRow.rawText)}
                    className="inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <Copy size={11} />
                    {copiedId === "rawRow" ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              <pre
                className="m-0 overflow-x-auto whitespace-pre-wrap rounded-xl border p-3.5 font-mono text-xs leading-relaxed"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--success)",
                }}
              >
                {inspectedRow.rawText}
              </pre>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 text-[11px]">
                <div
                  className="rounded-lg px-2.5 py-1.5"
                  style={{ backgroundColor: "var(--bg-surface)" }}
                >
                  <div style={{ color: "var(--text-muted)" }}>Input / Cached</div>
                  <div className="font-mono font-bold">
                    {inspectedRow.inputTokens} / {inspectedRow.cachedTokens}
                  </div>
                </div>
                <div
                  className="rounded-lg px-2.5 py-1.5"
                  style={{ backgroundColor: "var(--bg-surface)" }}
                >
                  <div style={{ color: "var(--text-muted)" }}>Output / Thought</div>
                  <div className="font-mono font-bold">
                    {inspectedRow.outputTokens} / {inspectedRow.thoughtTokens}
                  </div>
                </div>
                <div
                  className="rounded-lg px-2.5 py-1.5"
                  style={{ backgroundColor: "var(--bg-surface)" }}
                >
                  <div style={{ color: "var(--text-muted)" }}>Web Searches</div>
                  <div className="font-mono font-bold">{inspectedRow.searchCalls} call</div>
                </div>
                <div
                  className="rounded-lg px-2.5 py-1.5"
                  style={{ backgroundColor: "var(--bg-surface)" }}
                >
                  <div style={{ color: "var(--text-muted)" }}>Actual Probe Cost</div>
                  <div className="font-mono font-bold" style={{ color: "var(--accent)" }}>
                    ${inspectedRow.costUsd.toFixed(4)}
                  </div>
                </div>
              </div>
            </div>

            {/* Decoded 4 Buyer Angles */}
            <div>
              <h4
                className="text-xs font-bold uppercase tracking-wider m-0"
                style={{ color: "var(--text-muted)" }}
              >
                Decoded 4 Simulated Buyer Prompts (A1..A4)
              </h4>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {Object.entries(inspectedRow.angles).map(([angleKey, cKeys]) => (
                  <div
                    key={angleKey}
                    className="rounded-xl border p-3.5"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="text-xs font-bold" style={{ color: "var(--accent)" }}>
                      {ANGLE_LABELS[angleKey] ?? angleKey}
                    </div>
                    <ol className="mt-2 space-y-1 p-0 list-none text-xs">
                      {cKeys.map((ck, i) => {
                        const found = inspectedRow.entities.find((e) => e.canonicalKey === ck);
                        return (
                          <li key={ck} className="flex items-center justify-between gap-2">
                            <span className="truncate">
                              <span
                                className="mr-1.5 font-mono"
                                style={{ color: "var(--text-muted)" }}
                              >
                                {i + 1}.
                              </span>
                              <span
                                style={{
                                  color: found?.isTarget ? "var(--accent)" : "var(--text-primary)",
                                  fontWeight: found?.isTarget ? 700 : 500,
                                }}
                              >
                                {found?.name ?? ck}
                              </span>
                            </span>
                            {found?.domain && (
                              <span
                                className="font-mono text-[10px] shrink-0"
                                style={{ color: "var(--text-muted)" }}
                              >
                                {found.domain}
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                ))}
              </div>
            </div>

            {/* Fan-Out Queries & 0-Token Grounding Sources */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div
                className="rounded-xl border p-4"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div
                  className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
                  style={{ color: "var(--text-muted)" }}
                >
                  <Search size={13} style={{ color: "var(--accent)" }} />
                  AI Fan-Out Search Queries
                </div>
                <ul className="mt-2 space-y-1.5 p-0 list-none text-xs">
                  {inspectedRow.fanoutQueries.map((fq, idx) => (
                    <li
                      key={idx}
                      className="rounded-lg px-2.5 py-1.5 font-mono"
                      style={{ backgroundColor: "var(--bg-surface)" }}
                    >
                      &ldquo;{fq}&rdquo;
                    </li>
                  ))}
                </ul>
              </div>

              <div
                className="rounded-xl border p-4"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div
                  className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
                  style={{ color: "var(--text-muted)" }}
                >
                  <ArrowUpRight size={13} style={{ color: "var(--success)" }} />
                  0-Token Grounding Citations
                </div>
                <ul className="mt-2 space-y-1.5 p-0 list-none text-xs">
                  {inspectedRow.citedSources.map((src, idx) => (
                    <li
                      key={idx}
                      className="rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2"
                      style={{ backgroundColor: "var(--bg-surface)" }}
                    >
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate font-semibold hover:underline"
                        style={{ color: "var(--accent)" }}
                      >
                        {src.title || src.domain}
                      </a>
                      <CheckCircle2
                        size={12}
                        className="shrink-0"
                        style={{ color: "var(--success)" }}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </SlideOverDrawer>
    </div>
  );
}
