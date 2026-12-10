import { useMemo, useState } from "react";
import { Eye, Search } from "lucide-react";
import {
  GROUND_TRUTH_HEADLINE,
  type GroundTruthBenchmarkPayload,
  type GroundTruthValidationPair,
} from "../../benchmarks/index.ts";
import { GroundTruthPairDrawer } from "../components/GroundTruthPairDrawer.tsx";
import {
  KpiCard,
  SavingsPill,
  SegmentedGroup,
  StatusBadge,
  SurfaceCard,
} from "../components/Primitives.tsx";
import { CHANNEL_UI } from "../constants.ts";

export function GroundTruthPage({
  payload,
}: {
  payload: GroundTruthBenchmarkPayload | null;
}) {
  const [groupFilter, setGroupFilter] = useState<string>("all");
  const [channelFilter, setChannelFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [selectedPair, setSelectedPair] = useState<GroundTruthValidationPair | null>(null);

  const summary = useMemo<GroundTruthBenchmarkPayload>(
    () =>
      payload ?? {
        ...GROUND_TRUTH_HEADLINE,
        pairs: [],
      },
    [payload]
  );

  const filteredPairs = useMemo(() => {
    return summary.pairs.filter((p) => {
      if (groupFilter !== "all" && p.groupId !== groupFilter) return false;
      if (channelFilter !== "all" && p.channel !== channelFilter) return false;
      if (query.trim() && !p.keyword.toLowerCase().includes(query.trim().toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [summary.pairs, groupFilter, channelFilter, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between pb-4 border-b" style={{ borderColor: "var(--border-subtle)" }}>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest mb-1" style={{ color: "var(--accent)" }}>
            Empirical Ground-Truth Study · Captured {summary.capturedAt}
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight m-0">
            360 Real Consumer Chats vs. 90 Codebook v6 Probes
          </h1>
          <p className="text-sm mt-1 m-0" style={{ color: "var(--text-muted)" }}>
            Click any row below to inspect all 4 unedited full-text AI answers side-by-side against
            the single 6-line <code>Codebook v6</code> probe.
          </p>
        </div>

        {filteredPairs[0] && (
          <button
            type="button"
            onClick={() => setSelectedPair(filteredPairs[0]!)}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer shrink-0"
            style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
          >
            <Eye size={14} />
            Compare Sample Chat vs. Codebook
          </button>
        )}
      </div>

      {/* 4 Empirical Headline KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          highlight
          label="Text Output Reduction"
          value={`-${summary.totals.textTokenReductionPercent}%`}
          badge={<SavingsPill text="58 tok/prompt" />}
          subtitle={`${summary.totals.cbTextOutputTokens.toLocaleString("en-US")} vs ${summary.totals.gtTextOutputTokens.toLocaleString("en-US")} tok`}
        />
        <KpiCard
          label="Web Search Reduction"
          value={`-${summary.totals.searchCallReductionPercent}%`}
          subtitle={`${summary.totals.cbWebSearchCalls} locked vs ${summary.totals.gtWebSearchCalls.toLocaleString("en-US")} searches`}
        />
        <KpiCard
          label="Measured Cost Savings"
          value={`-${summary.totals.realtimeCostSavingsPercent}%`}
          subtitle={`$${summary.totals.cbMeasuredCostUsd.toFixed(2)} vs $${summary.totals.gtMeasuredCostUsd.toFixed(2)} (30 kws)`}
        />
        <KpiCard
          label="Market-Share Cosine"
          value="94.0-99.1%"
          subtitle="Bias within +/- 1.9 pp"
        />
      </div>

      {/* Perfectly Aligned 3-Column Industry Calibration Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 items-stretch">
        {summary.groupSummaries.map((g) => (
          <SurfaceCard key={g.groupId} className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-sm font-bold truncate" style={{ color: "var(--text-primary)" }}>
                {g.brandName} · {g.targetDomain}
              </span>
              <StatusBadge tone="success">{g.macroCosinePercent}% cosine</StatusBadge>
            </div>

            <div
              className="grid grid-cols-3 divide-x rounded-xl border py-2.5 text-center"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="px-2" style={{ borderColor: "var(--border-subtle)" }}>
                <div className="text-[10px] font-semibold uppercase" style={{ color: "var(--text-muted)" }}>
                  120 Chats
                </div>
                <div className="mt-0.5 text-base font-bold font-mono">{g.gtTargetSov}%</div>
              </div>
              <div className="px-2" style={{ borderColor: "var(--border-subtle)" }}>
                <div className="text-[10px] font-semibold uppercase" style={{ color: "var(--text-muted)" }}>
                  v5 Init
                </div>
                <div className="mt-0.5 text-base font-mono" style={{ color: "var(--text-muted)" }}>
                  {g.v5TargetSov}%
                </div>
              </div>
              <div className="px-2" style={{ borderColor: "var(--border-subtle)" }}>
                <div className="text-[10px] font-semibold uppercase" style={{ color: "var(--accent)" }}>
                  v6 Tuned
                </div>
                <div className="mt-0.5 text-base font-extrabold font-mono" style={{ color: "var(--accent)" }}>
                  {g.v6TargetSov}%
                </div>
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between text-[11px]" style={{ color: "var(--text-muted)" }}>
              <span>
                Bias: <strong style={{ color: "var(--text-secondary)" }}>{g.biasPp >= 0 ? `+${g.biasPp}` : g.biasPp} pp</strong>
              </span>
              <span>MAE: {g.maePp} pp</span>
            </div>
          </SurfaceCard>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedGroup
            value={groupFilter}
            onChange={setGroupFilter}
            options={[
              { value: "all", label: "All Industries (90)" },
              { value: "fintech_stripe", label: "Stripe (30)" },
              { value: "saas_hubspot", label: "HubSpot (30)" },
              { value: "ecommerce_sephora", label: "Sephora (30)" },
            ]}
          />
          <SegmentedGroup
            value={channelFilter}
            onChange={setChannelFilter}
            options={[
              { value: "all", label: "All Models" },
              { value: "chatgpt_app", label: "ChatGPT" },
              { value: "gemini_app", label: "Gemini App" },
              { value: "ai_overviews", label: "AI Overviews" },
            ]}
          />
        </div>

        <div className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: "var(--text-muted)" }}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter 30 keywords..."
            className="rounded-xl border pl-8 pr-3 py-1.5 text-xs outline-none w-56"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          />
        </div>
      </div>

      {/* Single-Scroll Clean Table (No Double Vertical Scrollbar) */}
      <div className="data-table-region">
        <table className="data-table">
          <thead>
            <tr>
              <th>Keyword &amp; Cluster</th>
              <th>Surface</th>
              <th style={{ textAlign: "right" }}>4 Real Chats SoV</th>
              <th style={{ textAlign: "right" }}>Codebook v6 SoV</th>
              <th style={{ textAlign: "right" }}>4 Chats Tokens</th>
              <th style={{ textAlign: "right" }}>Codebook Tokens</th>
            </tr>
          </thead>
          <tbody>
            {filteredPairs.map((p) => {
              const badge = CHANNEL_UI[p.channel];
              return (
                <tr key={p.id} onClick={() => setSelectedPair(p)} className="cursor-pointer">
                  <td>
                    <div className="font-semibold text-xs" style={{ color: "var(--text-primary)" }}>
                      {p.keyword}
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {p.brandName} · {p.cluster}
                    </div>
                  </td>
                  <td>
                    <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                      {badge.label}
                    </span>
                  </td>
                  <td className="font-mono text-xs whitespace-nowrap" style={{ textAlign: "right" }}>
                    {p.gtTargetSov.toFixed(1)}%
                  </td>
                  <td
                    className="font-mono text-xs font-bold whitespace-nowrap"
                    style={{ textAlign: "right", color: "var(--accent)" }}
                  >
                    {p.cbTargetSov.toFixed(1)}%
                  </td>
                  <td
                    className="font-mono text-xs whitespace-nowrap"
                    style={{ textAlign: "right", color: "var(--text-muted)" }}
                  >
                    {p.gtTotalOutputTokens.toLocaleString("en-US")} (${p.gtTotalCostUsd.toFixed(2)})
                  </td>
                  <td
                    className="font-mono text-xs font-semibold whitespace-nowrap"
                    style={{ textAlign: "right", color: "var(--success)" }}
                  >
                    {p.cbOutputTokens} (${p.cbCostUsd.toFixed(3)})
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <GroundTruthPairDrawer pair={selectedPair} onClose={() => setSelectedPair(null)} />
    </div>
  );
}
