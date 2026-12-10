/**
 * Ephemeral Zero-Storage BYOK Key Manager & Parallel Browser Worker-Pool Hook.
 *
 * Keeps OpenAI & Google Gemini API keys strictly in React memory (never persisted),
 * while checkpointing completed `ProbeResultRow` records to local `IndexedDB`.
 */

import { useCallback, useMemo, useRef, useState } from "react";
import {
  BENCHMARK_PRESETS,
  getPresetKeywordsWithClusters,
  type BenchmarkPresetId,
} from "../../benchmarks/index.ts";
import {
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
import {
  executeFullChatRequest,
  executeProbeWithRetry,
  verifyProviderKeyRequest,
} from "../lib/probeClient.ts";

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

  const [openaiKey, setOpenaiKey] = useState("");
  const [geminiKey, setGeminiKey] = useState("");
  const [keyStatus, setKeyStatus] = useState<{
    openai?: "verified" | "checking" | "error";
    gemini?: "verified" | "checking" | "error";
  }>({});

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
        const res = await verifyProviderKeyRequest(provider, openaiKey, geminiKey);
        if (!res.ok) {
          setKeyStatus((prev) => ({ ...prev, [provider]: "error" }));
          setBannerMsg({
            tone: "danger",
            text: res.error ?? `Failed to verify ${provider.toUpperCase()} key.`,
          });
        } else {
          setKeyStatus((prev) => ({ ...prev, [provider]: "verified" }));
          setBannerMsg({
            tone: "success",
            text: `${
              provider === "openai"
                ? "OpenAI (GPT-6.2 Sol)"
                : "Google Gemini (Gemini 4 Carbon & Hydrogen)"
            } key verified in RAM - zero server storage.`,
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
      const cp = resumeExisting ? customCheckpoint : null;
      const kwList = cp ? cp.keywords : parsedRunnerKeywords;
      const chList = cp ? cp.channels : runnerChannels;
      const brand = (cp ? cp.brandName : runnerBrand).trim();
      const domain = (cp ? cp.targetDomain : runnerDomain).trim();
      const aliases = cp
        ? cp.ownedAliases
        : runnerAliases
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
      const country = (cp ? cp.country : runnerCountry).trim();
      const language = (cp ? cp.language : runnerLanguage).trim();

      if (!brand || !domain || kwList.length === 0 || chList.length === 0) {
        setBannerMsg({
          tone: "danger",
          text: "Please enter a Brand Name, Target Domain, at least 1 keyword, and 1 AI surface.",
        });
        return;
      }

      if (chList.includes("chatgpt_app") && !openaiKey.trim() && !localFallbackKeys.openai) {
        setBannerMsg({
          tone: "danger",
          text: "Paste your OpenAI API key in RAM (or uncheck ChatGPT App to run Gemini-only).",
        });
        setActiveTab("runner");
        return;
      }
      if (
        (chList.includes("gemini_app") || chList.includes("ai_overviews")) &&
        !geminiKey.trim() &&
        !localFallbackKeys.gemini
      ) {
        setBannerMsg({
          tone: "danger",
          text: "Paste your Google Gemini API key in RAM (or uncheck Gemini surfaces).",
        });
        setActiveTab("runner");
        return;
      }

      const completedMap = new Map<string, ProbeResultRow>();
      for (const row of cp ? cp.rows : []) {
        if (row.status === "completed") completedMap.set(row.id, row);
      }

      const pendingTasks: Array<{ keyword: string; cluster: string; channelId: ChannelId }> = [];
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
      let geminiIndex = 0;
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

          const row = await executeProbeWithRetry({
            keyword: task.keyword,
            cluster: task.cluster,
            channelId: task.channelId,
            brandName: brand,
            targetDomain: domain,
            ownedAliases: aliases,
            country,
            language,
            isGeminiSearchFree: isGeminiFree,
            openaiKey,
            geminiKey,
            signal: controller.signal,
          });

          if (row) {
            rowsBuffer.set(row.id, row);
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

      setActiveDeepDiveKey(`${row.id}:${angle}`);
      setBannerMsg(null);

      try {
        const country =
          activeDatasetId === "custom_live" && customCheckpoint
            ? customCheckpoint.country
            : countryFallback || runnerCountry || "United States";
        const language =
          activeDatasetId === "custom_live" && customCheckpoint
            ? customCheckpoint.language
            : runnerLanguage || "English";

        const res = await executeFullChatRequest({
          keyword: row.keyword,
          channelId: row.channel,
          intent: row.intent,
          angle,
          country,
          language,
          openaiKey,
          geminiKey,
        });

        if (!res.deepDive) {
          setBannerMsg({ tone: "danger", text: res.error ?? "Full-chat deep dive failed." });
          return null;
        }

        if (customCheckpoint && customCheckpoint.rows.some((r) => r.id === row.id)) {
          const nextRows = customCheckpoint.rows.map((r) => {
            if (r.id !== row.id) return r;
            const filtered = (r.fullChats ?? []).filter((c) => c.angle !== angle);
            return { ...r, fullChats: [...filtered, res.deepDive!] };
          });
          const nextCp: CustomRunCheckpoint = {
            ...customCheckpoint,
            rows: nextRows,
            updatedAt: new Date().toISOString(),
          };
          setCustomCheckpoint(nextCp);
          await saveCustomCheckpoint(nextCp);
        }

        return res.deepDive;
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
