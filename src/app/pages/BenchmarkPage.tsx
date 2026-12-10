import {
  Activity,
  Coins,
  Download,
  Eye,
  ShieldCheck,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import type { BenchmarkPresetSpec } from "../../benchmarks/index.ts";
import type { AggregatedBenchmark, ChannelId, ProbeResultRow } from "../../core/index.ts";
import { BenchmarkLeaderboards } from "../components/BenchmarkLeaderboards.tsx";
import {
  KpiCard,
  SavingsPill,
  SegmentedGroup,
  StatusBadge,
  SurfaceCard,
} from "../components/Primitives.tsx";
import type { ActiveBrandMeta } from "../components/Sidebar.tsx";
import { CHANNEL_UI } from "../constants.ts";

export function BenchmarkPage({
  activeBrandMeta,
  activePreset,
  liveCapturedAt,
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
  return (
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
                : liveCapturedAt
                ? `Live API Data · 300 Real Calls (${liveCapturedAt})`
                : "Loading 900 Live API Calls..."}
            </StatusBadge>
          </div>
          <p className="text-sm mt-1 m-0" style={{ color: "var(--text-muted)" }}>
            Target:{" "}
            <strong style={{ color: "var(--text-primary)" }}>{activeBrandMeta.brandName}</strong> (
            {activeBrandMeta.targetDomain}) · {activeBrandMeta.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (aggregated.filteredRows[0]) onInspectRow(aggregated.filteredRows[0]);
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
            onClick={onExportCsv}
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
            onClick={onExportJson}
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
                  {aggregated.kpis.evaluatedBuyerPrompts.toLocaleString("en-US")} grounded buyer
                  prompts
                </strong>{" "}
                ({aggregated.kpis.uniqueKeywords} keywords × 4 buyer angles across{" "}
                {channelFilter === "all"
                  ? "3 consumer AI surfaces"
                  : CHANNEL_UI[channelFilter].label}
                )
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
              <span
                className="text-xl font-extrabold font-mono"
                style={{ color: "var(--text-secondary)" }}
              >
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
              <span
                className="text-xl font-extrabold font-mono"
                style={{ color: "var(--accent)" }}
              >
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
                  width: `${Math.max(3, 100 - aggregated.kpis.tokenReductionPercent)}%`,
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
          onChange={onChangeChannelFilter}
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
            onChange={(e) => onChangeClusterFilter(e.target.value)}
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
            onClick={() => onOpenRunner(activePreset)}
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
                  <div className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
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

      <BenchmarkLeaderboards aggregated={aggregated} />
    </div>
  );
}
