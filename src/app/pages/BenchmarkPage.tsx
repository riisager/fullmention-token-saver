import { Download, Eye, Zap } from "lucide-react";
import { BENCHMARK_PRESETS, type BenchmarkPresetSpec } from "../../benchmarks/index.ts";
import type { AggregatedBenchmark, ChannelId, ProbeResultRow } from "../../core/index.ts";
import { BenchmarkLeaderboards } from "../components/BenchmarkLeaderboards.tsx";
import {
  KpiCard,
  SavingsPill,
  SegmentedGroup,
} from "../components/Primitives.tsx";
import type { ActiveBrandMeta } from "../components/Sidebar.tsx";
import type { DatasetId } from "../constants.ts";
import type { CustomRunCheckpoint } from "../lib/idbStore.ts";

export function BenchmarkPage({
  activeDatasetId,
  onSelectDataset,
  customCheckpoint,
  activeBrandMeta,
  activePreset,
  aggregated,
  channelFilter,
  onChangeChannelFilter,
  clusterFilter,
  onChangeClusterFilter,
  availableClusters,
  onInspectRow,
  onExportCsv,
  onExportJson,
  onOpenRunner,
}: {
  activeDatasetId: DatasetId;
  onSelectDataset: (id: DatasetId) => void;
  customCheckpoint: CustomRunCheckpoint | null;
  activeBrandMeta: ActiveBrandMeta;
  activePreset: BenchmarkPresetSpec | null;
  liveCapturedAt: string | null;
  aggregated: AggregatedBenchmark;
  channelFilter: ChannelId | "all";
  onChangeChannelFilter: (ch: ChannelId | "all") => void;
  clusterFilter: string;
  onChangeClusterFilter: (c: string) => void;
  availableClusters: Array<{ name: string; keywordCount: number }>;
  onInspectRow: (row: ProbeResultRow) => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onOpenRunner: (preset: BenchmarkPresetSpec | null) => void;
}) {
  const datasetOptions: Array<{ value: DatasetId; label: string }> = BENCHMARK_PRESETS.map((p) => ({
    value: p.id,
    label: `${p.brandName} (100)`,
  }));
  if (customCheckpoint) {
    datasetOptions.push({
      value: "custom_live",
      label: `Custom · ${customCheckpoint.brandName}`,
    });
  }

  return (
    <div className="space-y-6">
      {/* Header + Dataset Switcher + Actions */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between pb-4 border-b" style={{ borderColor: "var(--border-subtle)" }}>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest mb-1" style={{ color: "var(--accent)" }}>
            Live Grounded Benchmark · {aggregated.kpis.evaluatedBuyerPrompts.toLocaleString("en-US")} Buyer Prompts
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight m-0">
            {activeBrandMeta.brandName}{" "}
            <span className="font-normal text-base" style={{ color: "var(--text-muted)" }}>
              ({activeBrandMeta.targetDomain})
            </span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedGroup
            value={activeDatasetId}
            onChange={onSelectDataset}
            options={datasetOptions}
          />
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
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
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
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

      {/* Clean Filter Row (No Transparent Sticky Bleed-Through) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedGroup
            value={channelFilter}
            onChange={onChangeChannelFilter}
            options={[
              { value: "all", label: "All Surfaces" },
              { value: "chatgpt_app", label: "ChatGPT" },
              { value: "gemini_app", label: "Gemini App" },
              { value: "ai_overviews", label: "AI Overviews" },
            ]}
          />

          <select
            value={clusterFilter}
            onChange={(e) => onChangeClusterFilter(e.target.value)}
            className="rounded-xl border px-3 py-1.5 text-xs font-medium outline-none cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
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
                {c.name} ({c.keywordCount})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (aggregated.filteredRows[0]) onInspectRow(aggregated.filteredRows[0]);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-secondary)",
            }}
          >
            <Eye size={13} />
            Inspect Sample Probe
          </button>
          <button
            type="button"
            onClick={() => onOpenRunner(activePreset)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer"
            style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
          >
            <Zap size={13} />
            Run Your Own Keywords
          </button>
        </div>
      </div>

      {/* Compact 4-Column KPI Row -> Keeps Leaderboard Above the Fold */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          highlight
          label="Target Commercial SoV"
          value={`${aggregated.kpis.commercialSov.toFixed(1)}%`}
          subtitle={`Across ${aggregated.kpis.completedProbes.toLocaleString("en-US")} grounded calls`}
        />
        <KpiCard
          label="Topic Coverage"
          value={`${aggregated.kpis.keywordCoveragePercent}%`}
          subtitle={`Mentioned in ${Math.round((aggregated.kpis.keywordCoveragePercent / 100) * aggregated.kpis.uniqueKeywords)} of ${aggregated.kpis.uniqueKeywords} keywords`}
        />
        <KpiCard
          label="Output Tokens / Prompt"
          value={`${aggregated.kpis.avgOutputTokensPerPrompt}`}
          badge={<SavingsPill text={`-${aggregated.kpis.tokenReductionPercent}%`} />}
          subtitle={`~${aggregated.kpis.avgOutputTokensPerProbe} tokens per 4-angle probe`}
        />
        <KpiCard
          label="Measured API Spend"
          value={`$${aggregated.kpis.actualSpendUsd.toFixed(2)}`}
          badge={<SavingsPill text={`-${aggregated.kpis.costSavingsPercent}%`} />}
          subtitle={`vs. ~$${aggregated.kpis.naiveSpendUsd.toFixed(0)} naive full-text baseline`}
        />
      </div>

      <BenchmarkLeaderboards aggregated={aggregated} />
    </div>
  );
}
