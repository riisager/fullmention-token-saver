import { useMemo, useState } from "react";
import { CheckCircle2, Eye, MessageSquareText, Search } from "lucide-react";
import {
  GROUND_TRUTH_HEADLINE,
  type GroundTruthBenchmarkPayload,
  type GroundTruthValidationPair,
} from "../../benchmarks/index.ts";
import {
  KpiCard,
  SavingsPill,
  SegmentedGroup,
  SlideOverDrawer,
  StatusBadge,
  SurfaceCard,
} from "../components/Primitives.tsx";
import { CHANNEL_UI } from "../constants.ts";

const ANGLE_TITLE: Record<string, string> = {
  A1: "P1 · Mainstream Best-Overall",
  A2: "P2 · Best Value / Budget / Small Team",
  A3: "P3 · Pro / Enterprise / Highest Quality",
  A4: "P4 · Ready-to-Buy / Trusted Websites",
};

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
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight m-0">
              Empirical Ground-Truth Proof (360 Real Chats vs. 90 Codebook v6 Calls)
            </h1>
            <StatusBadge tone="success">Live Captured · {summary.capturedAt}</StatusBadge>
          </div>
          <p className="text-sm mt-1 m-0" style={{ color: "var(--text-muted)" }}>
            Head-to-head validation comparing{" "}
            <strong>360 unconstrained full-text consumer AI chats</strong> (4 natural prompts × 30
            stratified keywords × 3 models) against{" "}
            <strong>90 single-call Universal Codebook v6 probes</strong>.
          </p>
        </div>

        {filteredPairs[0] && (
          <button
            type="button"
            onClick={() => setSelectedPair(filteredPairs[0]!)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white cursor-pointer shrink-0"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Eye size={14} />
            Compare 4 Real Chats vs. 6-Line Codebook
          </button>
        )}
      </div>

      {/* 4 Empirical Headline KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          highlight
          label="Output Reduction"
          value={`${summary.totals.textTokenReductionPercent}%`}
          badge={<SavingsPill text="58 tok/prompt" />}
          subtitle={`${summary.totals.cbTextOutputTokens.toLocaleString("en-US")} vs ${summary.totals.gtTextOutputTokens.toLocaleString("en-US")} tok`}
        />
        <KpiCard
          label="Search Call Savings"
          value={`${summary.totals.searchCallReductionPercent}%`}
          subtitle={`${summary.totals.cbWebSearchCalls} locked vs ${summary.totals.gtWebSearchCalls.toLocaleString("en-US")} calls`}
        />
        <KpiCard
          label="Realtime $ Savings"
          value={`${summary.totals.realtimeCostSavingsPercent}%`}
          subtitle={`$${summary.totals.cbMeasuredCostUsd.toFixed(2)} vs $${summary.totals.gtMeasuredCostUsd.toFixed(2)} (30 kws)`}
        />
        <KpiCard
          label="Market Cosine Sim"
          value="94.0% – 99.1%"
          subtitle="Retail, SaaS & Fintech fidelity"
        />
      </div>

      {/* 3 Industry Group Calibration Cards (v5 -> v6 Fine-Tuning Proof) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {summary.groupSummaries.map((g) => (
          <SurfaceCard key={g.groupId}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-extrabold" style={{ color: "var(--text-primary)" }}>
                {g.groupName}
              </span>
              <StatusBadge tone="success">{g.macroCosinePercent}% Cosine</StatusBadge>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div
                className="rounded-xl p-2.5 border"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div
                  className="text-[10px] font-bold uppercase"
                  style={{ color: "var(--text-muted)" }}
                >
                  120 Real Chats
                </div>
                <div className="mt-1 text-lg font-extrabold font-mono">{g.gtTargetSov}%</div>
              </div>
              <div
                className="rounded-xl p-2.5 border"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div
                  className="text-[10px] font-bold uppercase"
                  style={{ color: "var(--text-muted)" }}
                >
                  Codebook v5
                </div>
                <div
                  className="mt-1 text-lg font-bold font-mono"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {g.v5TargetSov}%
                </div>
              </div>
              <div
                className="rounded-xl p-2.5 border"
                style={{
                  backgroundColor: "var(--accent-soft)",
                  borderColor: "var(--accent)",
                }}
              >
                <div
                  className="text-[10px] font-bold uppercase"
                  style={{ color: "var(--accent)" }}
                >
                  Codebook v6
                </div>
                <div
                  className="mt-1 text-lg font-extrabold font-mono"
                  style={{ color: "var(--accent)" }}
                >
                  {g.v6TargetSov}%
                </div>
              </div>
            </div>
            <div
              className="mt-2.5 flex items-center justify-between text-[11px]"
              style={{ color: "var(--text-muted)" }}
            >
              <span>
                Signed Bias:{" "}
                <strong style={{ color: "var(--text-primary)" }}>
                  {g.biasPp >= 0 ? `+${g.biasPp}` : g.biasPp}pp
                </strong>
              </span>
              <span>Keyword MAE: {g.maePp}pp</span>
            </div>
          </SurfaceCard>
        ))}
      </div>

      {/* Filter Bar & 90 Real Probes vs 360 Chats Table */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedGroup
            value={groupFilter}
            onChange={setGroupFilter}
            options={[
              { value: "all", label: "All 3 Industries (90)" },
              { value: "ecommerce_sephora", label: "Sephora (30)" },
              { value: "saas_hubspot", label: "HubSpot (30)" },
              { value: "fintech_stripe", label: "Stripe (30)" },
            ]}
          />
          <SegmentedGroup
            value={channelFilter}
            onChange={setChannelFilter}
            options={[
              { value: "all", label: "All Models" },
              { value: "chatgpt_app", label: "GPT-6.2 Sol" },
              { value: "gemini_app", label: "Gemini 4 Carbon" },
              { value: "ai_overviews", label: "Gemini 4 Hydrogen" },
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
            placeholder="Search 30 validated topics..."
            className="rounded-xl border pl-8 pr-3 py-1.5 text-xs outline-none w-56"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          />
        </div>
      </div>

      <div className="data-table-region max-h-[65vh]">
        <table className="data-table">
          <thead>
            <tr>
              <th>Keyword &amp; Industry</th>
              <th>AI Surface</th>
              <th style={{ textAlign: "right" }}>4 Real Chats SoV</th>
              <th style={{ textAlign: "right" }}>Codebook v6 SoV</th>
              <th style={{ textAlign: "right" }}>4 Chats Gen Tok</th>
              <th style={{ textAlign: "right" }}>Codebook Text Tok</th>
            </tr>
          </thead>
          <tbody>
            {filteredPairs.map((p) => {
              const badge = CHANNEL_UI[p.channel];
              return (
                <tr
                  key={p.id}
                  onClick={() => setSelectedPair(p)}
                  className="cursor-pointer"
                >
                  <td>
                    <div className="font-bold text-xs" style={{ color: "var(--text-primary)" }}>
                      {p.keyword}
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {p.groupName} · {p.cluster}
                    </div>
                  </td>
                  <td>
                    <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                  </td>
                  <td
                    className="font-mono text-xs font-bold whitespace-nowrap"
                    style={{ textAlign: "right" }}
                  >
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
                    {p.gtTotalOutputTokens.toLocaleString("en-US")} tok ($
                    {p.gtTotalCostUsd.toFixed(3)})
                  </td>
                  <td
                    className="font-mono text-xs font-bold whitespace-nowrap"
                    style={{ textAlign: "right", color: "var(--success)" }}
                  >
                    {p.cbOutputTokens} tok (${p.cbCostUsd.toFixed(4)})
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Side-by-Side Real Full-Text Chats vs 6-Line Codebook v6 Drawer */}
      <SlideOverDrawer
        open={Boolean(selectedPair)}
        onClose={() => setSelectedPair(null)}
        title={selectedPair ? selectedPair.keyword : ""}
        subtitle={
          selectedPair ? (
            <span>
              {selectedPair.groupName} · {CHANNEL_UI[selectedPair.channel].label} (
              {selectedPair.model}) · 4 Real Chats SoV:{" "}
              <strong>{selectedPair.gtTargetSov}%</strong> vs. Codebook v6:{" "}
              <strong style={{ color: "var(--accent)" }}>{selectedPair.cbTargetSov}%</strong>
            </span>
          ) : undefined
        }
      >
        {selectedPair && (
          <div className="space-y-6">
            <div
              className="rounded-2xl border p-4"
              style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--accent)" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span
                  className="text-xs font-extrabold uppercase tracking-wider"
                  style={{ color: "var(--accent)" }}
                >
                  1 Single Codebook v6 Call ({selectedPair.cbOutputTokens} Text Output Tokens · $
                  {selectedPair.cbCostUsd.toFixed(4)})
                </span>
                <SavingsPill
                  text={`${Math.round(
                    (1 -
                      selectedPair.cbOutputTokens /
                        Math.max(1, selectedPair.gtTotalOutputTokens)) *
                      100
                  )}% Fewer Tokens than 4 Real Chats`}
                />
              </div>
              <pre
                className="m-0 whitespace-pre-wrap [overflow-wrap:anywhere] rounded-xl border p-3.5 font-mono text-xs leading-relaxed"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--success)",
                }}
              >
                {selectedPair.cbRawText}
              </pre>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-3">
                <MessageSquareText size={15} style={{ color: "var(--accent)" }} />
                <h4
                  className="text-xs font-bold uppercase tracking-wider m-0"
                  style={{ color: "var(--text-muted)" }}
                >
                  4 Real Unconstrained Consumer Chats (
                  {selectedPair.gtTotalOutputTokens.toLocaleString("en-US")} Gen Tokens · $
                  {selectedPair.gtTotalCostUsd.toFixed(3)})
                </h4>
              </div>

              <div className="space-y-3">
                {selectedPair.gtChats.map((ch) => (
                  <div
                    key={ch.angle}
                    className="rounded-xl border p-4"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold" style={{ color: "var(--accent)" }}>
                        {ANGLE_TITLE[ch.angle] ?? ch.angle}
                      </span>
                      <span
                        className="font-mono text-[11px]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {ch.outputTokens} text + {ch.thoughtTokens} thought tok
                      </span>
                    </div>
                    <div
                      className="mt-1.5 text-[11px] italic"
                      style={{ color: "var(--text-muted)" }}
                    >
                      &ldquo;{ch.prompt}&rdquo;
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {ch.extractedEntities.map((ent, idx) => (
                        <span
                          key={`${ent.domain}-${idx}`}
                          className="inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold"
                          style={{
                            backgroundColor: "var(--bg-surface)",
                            borderColor: "var(--border-subtle)",
                            color: "var(--text-primary)",
                          }}
                        >
                          <span
                            className="font-mono text-[10px]"
                            style={{ color: "var(--text-muted)" }}
                          >
                            #{idx + 1}
                          </span>
                          {ent.name}
                          <span
                            className="font-mono text-[10px]"
                            style={{ color: "var(--accent)" }}
                          >
                            #{ent.role}
                          </span>
                        </span>
                      ))}
                    </div>

                    <p
                      className="mt-2.5 mb-0 rounded-lg p-2.5 text-xs leading-relaxed whitespace-pre-wrap"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {ch.answerExcerpt}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {selectedPair.cbCitedSources.length > 0 && (
              <div
                className="rounded-xl border p-4"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div
                  className="text-xs font-bold uppercase tracking-wider mb-2"
                  style={{ color: "var(--text-muted)" }}
                >
                  Live Grounding Sources Captured at 0 Output Tokens
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedPair.cbCitedSources.slice(0, 8).map((s, i) => (
                    <a
                      key={i}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold no-underline hover:underline"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--accent)",
                      }}
                    >
                      <CheckCircle2 size={11} style={{ color: "var(--success)" }} />
                      {s.domain}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </SlideOverDrawer>
    </div>
  );
}
