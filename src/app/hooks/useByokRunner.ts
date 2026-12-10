/**
 * Ephemeral Zero-Storage BYOK Key Manager & Parallel Browser Worker-Pool Hook.
 *
 * Manages:
 * - Browser-RAM-only OpenAI & Google Gemini API keys (never written to storage).
 * - Batch configuration (1 to 2,500 keywords, target brand/domain, AI surfaces, concurrency).
 * - Parallel `fetch("/api/probe")` worker-pool with exponential retry and incremental
 *   `IndexedDB` checkpointing for Pause / Resume support.
 */

import { useCallback, useMemo, useRef, useState } from "react";
import {
  BENCHMARK_PRESETS,
  getPresetKeywordsWithClusters,
  type BenchmarkPresetId,
} from "../../benchmarks/index.ts";
import {
  CHANNELS,
  estimateScanCost,
  type BuyerAngleId,
  type ChannelId,
  type FullChatDeepDive,
  type ProbeResultRow,
} from "../../core/index.ts";
import { CHANNEL_UI, type DatasetId, type TabId } from "../constants.ts";
import { buildThousandKeywordScaleList, parseKeywordLines } from "../lib/exporters.ts";
import {
  clearCustomCheckpoint,
  saveCustomCheckpoint,
  type CustomRunCheckpoint,
} from "../lib/idbStore.ts";

export interface BannerMessage {
  tone: "success" | "danger";
  text: string;
}

export function useByokRunner(opts: {
  localFallbackKeys: { openai: boolean; gemini: boolean };
  customCheckpoint: CustomRunCheckpoint | null;
  setCustomCheckpoint: (cp: CustomRunCheckpoint | null) => void;
  activeDatasetId: DatasetId;
  setActiveDatasetId: (id: DatasetId) => void;
  setClusterFilter: (c: string) => void;
  setActiveTab: (tab: TabId) => void;
  setBannerMsg: (msg: BannerMessage | null) => void;
}) {
  const {
    localFallbackKeys,
    customCheckpoint,
    setCustomCheckpoint,
    activeDatasetId,
    setActiveDatasetId,
    setClusterFilter,
    setActiveTab,
    setBannerMsg,
  } = opts;

  // Ephemeral Zero-Storage BYOK Keys (strictly in React memory)
  const [openaiKey, setOpenaiKey] = useState("");
  const [geminiKey, setGeminiKey] = useState("");
  const [keyStatus, setKeyStatus] = useState<{
    openai?: "verified" | "checking" | "error";
    gemini?: "verified" | "checking" | "error";
  }>({});

  // Batch Configuration State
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

  const [isRunningLive, setIsRunningLive] = useState(false);
  const [activeDeepDiveKey, setActiveDeepDiveKey] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const parsedRunnerKeywords = useMemo(
    () => parseKeywordLines(runnerKeywordsText),
    [runnerKeywordsText]
  );

  const liveCostEstimate = useMemo(
    () => estimateScanCost(Math.max(1, parsedRunnerKeywords.length), runnerChannels, 5000),
    [parsedRunnerKeywords.length, runnerChannels]
  );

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

  const loadPresetIntoRunner = useCallback(
    (presetId: BenchmarkPresetId, scale1000 = false) => {
      const preset = BENCHMARK_PRESETS.find((x) => x.id === presetId) ?? BENCHMARK_PRESETS[0]!;
      setRunnerBrand(preset.brandName);
      setRunnerDomain(preset.targetDomain);
      setRunnerAliases(preset.ownedAliases.join(", "));
      setRunnerCountry(preset.country);
      setRunnerLanguage(preset.language);
      setRunnerKeywordsText(
        scale1000
          ? buildThousandKeywordScaleList(presetId)
          : getPresetKeywordsWithClusters(presetId)
              .map((x) => `${x.keyword} | ${x.cluster}`)
              .join("\n")
      );
      setActiveTab("runner");
    },
    [setActiveTab]
  );

  const verifyKey = useCallback(
    async (provider: "openai" | "gemini") => {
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
              provider === "openai"
                ? "OpenAI (GPT-6.2 Sol)"
                : "Google Gemini (Gemini 4 Carbon & Hydrogen)"
            } key verified in RAM — zero server storage.`,
          });
        }
      } catch {
        setKeyStatus((prev) => ({ ...prev, [provider]: "error" }));
      }
    },
    [geminiKey, openaiKey, setBannerMsg]
  );

  const toggleRunnerChannel = useCallback((ch: ChannelId) => {
    setRunnerChannels((prev) =>
      prev.includes(ch) ? prev.filter((x) => x !== ch) : [...prev, ch]
    );
  }, []);

  const startOrResumeRun = useCallback(
    async (resumeExisting: boolean) => {
      const kwList =
        resumeExisting && customCheckpoint ? customCheckpoint.keywords : parsedRunnerKeywords;
      const chList =
        resumeExisting && customCheckpoint ? customCheckpoint.channels : runnerChannels;
      const brand = (
        resumeExisting && customCheckpoint ? customCheckpoint.brandName : runnerBrand
      ).trim();
      const domain = (
        resumeExisting && customCheckpoint ? customCheckpoint.targetDomain : runnerDomain
      ).trim();
      const aliases =
        resumeExisting && customCheckpoint
          ? customCheckpoint.ownedAliases
          : runnerAliases
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
      const country = (
        resumeExisting && customCheckpoint ? customCheckpoint.country : runnerCountry
      ).trim();
      const language = (
        resumeExisting && customCheckpoint ? customCheckpoint.language : runnerLanguage
      ).trim();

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
        setBannerMsg({
          tone: "success",
          text: "All probes in this checkpoint are already completed.",
        });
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

              const payload = (await resp.json()) as { row?: ProbeResultRow };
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
      setActiveDatasetId,
      setActiveTab,
      setBannerMsg,
      setClusterFilter,
      setCustomCheckpoint,
    ]
  );

  const pauseRun = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsRunningLive(false);
  }, []);

  const resetCheckpoint = useCallback(async () => {
    abortControllerRef.current?.abort();
    setIsRunningLive(false);
    await clearCustomCheckpoint();
    setCustomCheckpoint(null);
    if (activeDatasetId === "custom_live") {
      setActiveDatasetId("ecommerce_sephora");
    }
  }, [activeDatasetId, setActiveDatasetId, setCustomCheckpoint]);

  const runFullChatDeepDive = useCallback(
    async (
      row: ProbeResultRow,
      angle: BuyerAngleId,
      countryFallback: string
    ): Promise<FullChatDeepDive | null> => {
      const provider = CHANNEL_UI[row.channel].provider;
      const hasProviderKey =
        provider === "openai"
          ? Boolean(openaiKey.trim() || localFallbackKeys.openai)
          : Boolean(geminiKey.trim() || localFallbackKeys.gemini);

      if (!hasProviderKey) {
        setBannerMsg({
          tone: "danger",
          text: `Paste your ${
            provider === "openai" ? "OpenAI" : "Google Gemini"
          } API key in Browser RAM on the Live BYOK Runner tab to run a live Full-Chat Deep Dive.`,
        });
        return null;
      }

      const taskKey = `${row.id}:${angle}`;
      setActiveDeepDiveKey(taskKey);
      setBannerMsg(null);

      try {
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (openaiKey.trim()) headers["X-OpenAI-Key"] = openaiKey.trim();
        if (geminiKey.trim()) headers["X-Gemini-Key"] = geminiKey.trim();

        const country =
          activeDatasetId === "custom_live" && customCheckpoint
            ? customCheckpoint.country
            : countryFallback || runnerCountry || "United States";
        const language =
          activeDatasetId === "custom_live" && customCheckpoint
            ? customCheckpoint.language
            : runnerLanguage || "English";

        const resp = await fetch("/api/full-chat", {
          method: "POST",
          headers,
          body: JSON.stringify({
            keyword: row.keyword,
            channelId: row.channel,
            intent: row.intent,
            angle,
            country,
            language,
            isGeminiSearchFree: true,
          }),
        });

        const payload = (await resp.json()) as { deepDive?: FullChatDeepDive; error?: string };
        if (!resp.ok || !payload.deepDive) {
          setBannerMsg({
            tone: "danger",
            text: payload.error ?? "Full-chat deep dive failed.",
          });
          return null;
        }

        const deepDive = payload.deepDive;

        // Persist automatically into customCheckpoint if row belongs to active custom run
        if (customCheckpoint && customCheckpoint.rows.some((r) => r.id === row.id)) {
          const nextRows = customCheckpoint.rows.map((r) => {
            if (r.id !== row.id) return r;
            const filtered = (r.fullChats ?? []).filter((c) => c.angle !== angle);
            return { ...r, fullChats: [...filtered, deepDive] };
          });
          const nextCp: CustomRunCheckpoint = {
            ...customCheckpoint,
            rows: nextRows,
            updatedAt: new Date().toISOString(),
          };
          setCustomCheckpoint(nextCp);
          await saveCustomCheckpoint(nextCp);
        }

        return deepDive;
      } catch (err) {
        setBannerMsg({
          tone: "danger",
          text: err instanceof Error ? err.message : "Network error during Full-Chat Deep Dive.",
        });
        return null;
      } finally {
        setActiveDeepDiveKey(null);
      }
    },
    [
      activeDatasetId,
      customCheckpoint,
      geminiKey,
      localFallbackKeys.gemini,
      localFallbackKeys.openai,
      openaiKey,
      runnerCountry,
      runnerLanguage,
      setBannerMsg,
      setCustomCheckpoint,
    ]
  );

  return {
    openaiKey,
    setOpenaiKey,
    geminiKey,
    setGeminiKey,
    keyStatus,
    verifyKey,
    hasRamKey,
    runnerBrand,
    setRunnerBrand,
    runnerDomain,
    setRunnerDomain,
    runnerAliases,
    setRunnerAliases,
    runnerCountry,
    setRunnerCountry,
    runnerLanguage,
    setRunnerLanguage,
    runnerChannels,
    toggleRunnerChannel,
    runnerConcurrency,
    setRunnerConcurrency,
    runnerKeywordsText,
    setRunnerKeywordsText,
    parsedRunnerKeywords,
    liveCostEstimate,
    isRunningLive,
    activeDeepDiveKey,
    customProgress,
    loadPresetIntoRunner,
    startOrResumeRun,
    pauseRun,
    resetCheckpoint,
    runFullChatDeepDive,
  };
}
