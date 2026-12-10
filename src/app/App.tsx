import { useEffect, useMemo, useState } from "react";
import { Loader2, Pause, Play, X } from "lucide-react";
import {
  BENCHMARK_PRESETS,
  hydrateLivePresetRows,
  type GroundTruthBenchmarkPayload,
  type LiveBenchmarks900Payload,
} from "../benchmarks/index.ts";
import {
  aggregateProbeResults,
  type BuyerAngleId,
  type ChannelId,
  type FullChatDeepDive,
  type ProbeResultRow,
} from "../core/index.ts";
import { CodebookDrawer } from "./components/CodebookDrawer.tsx";
import { Sidebar, type ActiveBrandMeta } from "./components/Sidebar.tsx";
import { CHANNEL_UI, type DatasetId, type TabId } from "./constants.ts";
import { useByokRunner, type BannerMessage } from "./hooks/useByokRunner.ts";
import { useTheme } from "./hooks/useTheme.ts";
import { exportBenchmarkCsv, exportBenchmarkJson } from "./lib/exporters.ts";
import { loadCustomCheckpoint, type CustomRunCheckpoint } from "./lib/idbStore.ts";
import { ArchitecturePage } from "./pages/ArchitecturePage.tsx";
import { BenchmarkPage } from "./pages/BenchmarkPage.tsx";
import { GroundTruthPage } from "./pages/GroundTruthPage.tsx";
import { LiveRunnerPage } from "./pages/LiveRunnerPage.tsx";
import { MatrixPage } from "./pages/MatrixPage.tsx";
import { VisualGuidePage } from "./pages/VisualGuidePage.tsx";

export default function App() {
  const { theme, toggleTheme } = useTheme();

  const [activeTab, setActiveTabState] = useState<TabId>("explainer");
  const [activeDatasetId, setActiveDatasetId] = useState<DatasetId>("fintech_stripe");
  const [channelFilter, setChannelFilter] = useState<ChannelId | "all">("all");
  const [clusterFilter, setClusterFilter] = useState<string>("all");
  const [inspectedRow, setInspectedRow] = useState<ProbeResultRow | null>(null);
  const [bannerMsg, setBannerMsg] = useState<BannerMessage | null>(null);

  const setActiveTab = (tab: TabId) => {
    setActiveTabState(tab);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };

  const [localFallbackKeys, setLocalFallbackKeys] = useState<{
    openai: boolean;
    gemini: boolean;
  }>({ openai: false, gemini: false });
  const [customCheckpoint, setCustomCheckpoint] = useState<CustomRunCheckpoint | null>(null);
  const [gtPayload, setGtPayload] = useState<GroundTruthBenchmarkPayload | null>(null);
  const [liveBenchmarks, setLiveBenchmarks] = useState<LiveBenchmarks900Payload | null>(null);
  const [presetFullChats, setPresetFullChats] = useState<Record<string, FullChatDeepDive[]>>({});

  // Load Worker health, 900 real live API probes, 360-chat Ground-Truth payload & IndexedDB checkpoint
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
      } catch {
        // Offline / static file fallback
      }

      const cp = await loadCustomCheckpoint();
      if (cp && cp.rows.length > 0) {
        setCustomCheckpoint(cp);
      }
    })();
  }, []);

  const runner = useByokRunner({
    localFallbackKeys,
    customCheckpoint,
    setCustomCheckpoint,
    activeDatasetId,
    setActiveDatasetId,
    setClusterFilter,
    setActiveTab,
    setBannerMsg,
  });

  const activePreset = useMemo(
    () => BENCHMARK_PRESETS.find((p) => p.id === activeDatasetId) ?? null,
    [activeDatasetId]
  );

  const activeBrandMeta = useMemo<ActiveBrandMeta>(() => {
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
      return hydrateLivePresetRows(pId, liveBenchmarks).map((r) =>
        presetFullChats[r.id] ? { ...r, fullChats: presetFullChats[r.id] } : r
      );
    }
    return [];
  }, [activeDatasetId, activePreset, customCheckpoint, liveBenchmarks, presetFullChats]);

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

  return (
    <div
      className="min-h-screen flex flex-col lg:flex-row"
      style={{ backgroundColor: "var(--bg-app)", color: "var(--text-primary)" }}
    >
      <Sidebar
        theme={theme}
        onToggleTheme={toggleTheme}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        filteredRowCount={aggregated.filteredRows.length}
        isRunningLive={runner.isRunningLive}
        hasRamKey={runner.hasRamKey}
      />

      <main className="flex-1 min-w-0 px-5 py-6 sm:px-8 lg:px-10 lg:py-8 max-w-[1320px] w-full mx-auto">
        {/* Live Progress Banner when running 1..2,500 keywords */}
        {(runner.isRunningLive ||
          (runner.customProgress &&
            activeDatasetId === "custom_live" &&
            runner.customProgress.pct < 100)) &&
          runner.customProgress && (
            <div
              className="mb-6 rounded-2xl p-4 border"
              style={{
                backgroundColor: "var(--accent-soft)",
                borderColor: "var(--accent)",
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-2.5 text-sm font-bold">
                  {runner.isRunningLive ? (
                    <Loader2 size={16} className="animate-spin" style={{ color: "var(--accent)" }} />
                  ) : (
                    <Pause size={16} style={{ color: "var(--warning)" }} />
                  )}
                  <span>
                    {runner.isRunningLive
                      ? "Live Grounded BYOK Worker-Pool Running"
                      : "Checkpoint Paused in IndexedDB"}{" "}
                    ({runner.customProgress.done}/{runner.customProgress.total} surface probes ·{" "}
                    {(runner.customProgress.done * 4).toLocaleString("en-US")} buyer prompts
                    evaluated)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {runner.isRunningLive ? (
                    <button
                      type="button"
                      onClick={runner.pauseRun}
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
                      onClick={() => void runner.startOrResumeRun(true)}
                      className="inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold cursor-pointer"
                      style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
                    >
                      <Play size={12} /> Resume
                    </button>
                  )}
                  <span className="font-mono text-xs font-bold" style={{ color: "var(--accent)" }}>
                    {runner.customProgress.pct}%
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
                    width: `${Math.max(4, runner.customProgress.pct)}%`,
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

        {activeTab === "explainer" && <VisualGuidePage onNavigate={setActiveTab} />}

        {activeTab === "overview" && (
          <BenchmarkPage
            activeDatasetId={activeDatasetId}
            onSelectDataset={(id) => {
              setActiveDatasetId(id);
              setClusterFilter("all");
            }}
            customCheckpoint={customCheckpoint}
            activeBrandMeta={activeBrandMeta}
            activePreset={activePreset}
            liveCapturedAt={liveBenchmarks?.capturedAt ?? null}
            aggregated={aggregated}
            channelFilter={channelFilter}
            onChangeChannelFilter={setChannelFilter}
            clusterFilter={clusterFilter}
            onChangeClusterFilter={setClusterFilter}
            availableClusters={availableClusters}
            onInspectRow={setInspectedRow}
            onExportCsv={() => exportBenchmarkCsv(aggregated, activeBrandMeta.targetDomain)}
            onExportJson={() =>
              exportBenchmarkJson(
                aggregated,
                activeBrandMeta.brandName,
                activeBrandMeta.targetDomain
              )
            }
            onOpenRunner={(preset) => {
              if (preset) {
                runner.loadPresetIntoRunner(preset.id, false);
              } else {
                setActiveTab("runner");
              }
            }}
          />
        )}

        {activeTab === "ground_truth" && <GroundTruthPage payload={gtPayload} />}

        {activeTab === "matrix" && (
          <MatrixPage
            activeDatasetId={activeDatasetId}
            onSelectDataset={(id) => {
              setActiveDatasetId(id);
              setClusterFilter("all");
            }}
            customCheckpoint={customCheckpoint}
            rows={aggregated.filteredRows}
            channelFilter={channelFilter}
            onChangeChannelFilter={setChannelFilter}
            onInspectRow={setInspectedRow}
          />
        )}

        {activeTab === "runner" && (
          <LiveRunnerPage
            openaiKey={runner.openaiKey}
            onChangeOpenaiKey={runner.setOpenaiKey}
            geminiKey={runner.geminiKey}
            onChangeGeminiKey={runner.setGeminiKey}
            localFallbackKeys={localFallbackKeys}
            keyStatus={runner.keyStatus}
            onVerifyKey={(provider) => void runner.verifyKey(provider)}
            runnerBrand={runner.runnerBrand}
            onChangeRunnerBrand={runner.setRunnerBrand}
            runnerDomain={runner.runnerDomain}
            onChangeRunnerDomain={runner.setRunnerDomain}
            runnerAliases={runner.runnerAliases}
            onChangeRunnerAliases={runner.setRunnerAliases}
            runnerCountry={runner.runnerCountry}
            onChangeRunnerCountry={runner.setRunnerCountry}
            runnerLanguage={runner.runnerLanguage}
            onChangeRunnerLanguage={runner.setRunnerLanguage}
            runnerChannels={runner.runnerChannels}
            onToggleRunnerChannel={runner.toggleRunnerChannel}
            runnerConcurrency={runner.runnerConcurrency}
            onChangeRunnerConcurrency={runner.setRunnerConcurrency}
            runnerKeywordsText={runner.runnerKeywordsText}
            onChangeRunnerKeywordsText={runner.setRunnerKeywordsText}
            parsedKeywordCount={runner.parsedRunnerKeywords.length}
            liveCostEstimate={runner.liveCostEstimate}
            isRunningLive={runner.isRunningLive}
            customCheckpoint={customCheckpoint}
            onLoadPreset={runner.loadPresetIntoRunner}
            onStartOrResumeRun={(resume) => void runner.startOrResumeRun(resume)}
            onPauseRun={runner.pauseRun}
            onResetCheckpoint={() => void runner.resetCheckpoint()}
          />
        )}

        {activeTab === "architecture" && <ArchitecturePage />}
      </main>

      <CodebookDrawer
        row={inspectedRow}
        gtPair={
          inspectedRow && gtPayload
            ? gtPayload.pairs.find(
                (p) =>
                  p.channel === inspectedRow.channel &&
                  p.keyword.toLowerCase() === inspectedRow.keyword.toLowerCase()
              ) ?? null
            : null
        }
        country={activeBrandMeta.country}
        hasProviderKey={
          inspectedRow
            ? CHANNEL_UI[inspectedRow.channel].provider === "openai"
              ? Boolean(runner.openaiKey.trim() || localFallbackKeys.openai)
              : Boolean(runner.geminiKey.trim() || localFallbackKeys.gemini)
            : false
        }
        isRunningDeepDive={Boolean(
          inspectedRow && runner.activeDeepDiveKey?.startsWith(`${inspectedRow.id}:`)
        )}
        onRunDeepDive={(targetRow: ProbeResultRow, angle: BuyerAngleId) => {
          void (async () => {
            const deepDive = await runner.runFullChatDeepDive(
              targetRow,
              angle,
              activeBrandMeta.country
            );
            if (!deepDive) return;
            if (activeDatasetId !== "custom_live") {
              setPresetFullChats((prev) => {
                const existing = (prev[targetRow.id] ?? []).filter((c) => c.angle !== angle);
                return { ...prev, [targetRow.id]: [...existing, deepDive] };
              });
            }
            setInspectedRow((prev) => {
              if (!prev || prev.id !== targetRow.id) return prev;
              const existing = (prev.fullChats ?? []).filter((c) => c.angle !== angle);
              return { ...prev, fullChats: [...existing, deepDive] };
            });
          })();
        }}
        onOpenRunnerTab={() => setActiveTab("runner")}
        onClose={() => setInspectedRow(null)}
      />
    </div>
  );
}
