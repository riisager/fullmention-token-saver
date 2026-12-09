import {
  Activity,
  Coins,
  Download,
  ExternalLink,
  Eye,
  ShieldCheck,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import type { BenchmarkPresetSpec } from "../../benchmarks/index.ts";
import type { AggregatedBenchmark, ChannelId, ProbeResultRow } from "../../core/index.ts";
import {
  KpiCard,
  SavingsPill,
  SegmentedGroup,
  StatusBadge,
  SurfaceCard,
} from "../components/Primitives.tsx";
import type { ActiveBrandMeta } from "../components/Sidebar.tsx";
import { CHANNEL_UI, ROLE_UI } from "../constants.ts";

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
                          <span className="font-bold" style={{ color: "var(--text-primary)" }}>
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
                    <div className="truncate text-[11px]" style={{ color: "var(--text-muted)" }}>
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
  );
}
