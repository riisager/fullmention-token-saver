import { ExternalLink } from "lucide-react";
import type { AggregatedBenchmark } from "../../core/index.ts";
import { CHANNEL_UI } from "../constants.ts";
import { StatusBadge, SurfaceCard } from "./Primitives.tsx";

export function BenchmarkLeaderboards({
  aggregated,
}: {
  aggregated: AggregatedBenchmark;
}) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      {/* Left 7 Cols: Clean Commercial Share-of-Voice Table */}
      <div className="lg:col-span-7">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-bold m-0">
            Commercial Share-of-Voice Leaderboard
          </h2>
          <span className="text-xs" style={{ color: "var(--text-muted)" }}>
            Brands (#B) &amp; Providers (#P)
          </span>
        </div>

        <div className="data-table-region">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: "44px" }}>#</th>
                <th>Entity</th>
                <th>Type</th>
                <th style={{ textAlign: "right" }}>Presence</th>
                <th style={{ textAlign: "right" }}>Share of Voice</th>
              </tr>
            </thead>
            <tbody>
              {aggregated.commercialLeaderboard.slice(0, 15).map((item, idx) => (
                <tr
                  key={item.canonicalKey}
                  style={item.isTarget ? { backgroundColor: "var(--accent-soft)" } : undefined}
                >
                  <td className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                    {idx + 1}
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs" style={{ color: "var(--text-primary)" }}>
                        {item.name}
                      </span>
                      {item.isTarget && <StatusBadge tone="accent">Target</StatusBadge>}
                    </div>
                    {item.domain && (
                      <div
                        className="font-mono text-[11px] truncate max-w-[200px]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {item.domain}
                      </div>
                    )}
                  </td>
                  <td className="whitespace-nowrap">
                    <span className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {item.role === "P" ? "Retailer (#P)" : "Brand (#B)"}
                    </span>
                  </td>
                  <td
                    className="font-mono text-xs whitespace-nowrap"
                    style={{ textAlign: "right", color: "var(--text-muted)" }}
                  >
                    {item.presencePercent}%
                  </td>
                  <td className="whitespace-nowrap" style={{ textAlign: "right" }}>
                    <div className="flex items-center justify-end gap-2.5">
                      <div
                        className="hidden sm:block h-1.5 w-14 overflow-hidden rounded-full shrink-0"
                        style={{ backgroundColor: "var(--bg-elevated)" }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, item.sovPercent * 2.2)}%`,
                            backgroundColor: item.isTarget ? "var(--accent)" : "var(--text-muted)",
                          }}
                        />
                      </div>
                      <span
                        className="font-mono text-xs font-bold w-12 text-right"
                        style={{
                          color: item.isTarget ? "var(--accent)" : "var(--text-primary)",
                        }}
                      >
                        {item.sovPercent.toFixed(1)}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right 5 Cols: By AI Surface + 0-Token Grounding Sources */}
      <div className="space-y-5 lg:col-span-5">
        <SurfaceCard className="p-5">
          <div className="flex items-baseline justify-between mb-3">
            <h3 className="text-sm font-bold m-0">Share of Voice by AI Surface</h3>
            <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              3 grounded models
            </span>
          </div>
          <div className="space-y-3">
            {aggregated.channelBreakdown.map((ch) => {
              const meta = CHANNEL_UI[ch.channelId];
              return (
                <div key={ch.channelId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold" style={{ color: "var(--text-primary)" }}>
                      {meta.label}{" "}
                      <span className="font-mono text-[11px] font-normal" style={{ color: "var(--text-muted)" }}>
                        ({ch.model})
                      </span>
                    </span>
                    <span className="font-mono font-bold" style={{ color: "var(--text-primary)" }}>
                      {ch.commercialSov.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className="h-1.5 flex-1 overflow-hidden rounded-full"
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
                    <span className="font-mono text-[10px] shrink-0" style={{ color: "var(--text-muted)" }}>
                      {ch.avgOutputTokens} tok · ${ch.costUsd.toFixed(2)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-5">
          <div className="flex items-baseline justify-between mb-1">
            <h3 className="text-sm font-bold m-0">0-Token Cited Domains &amp; Gaps</h3>
            <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              API metadata
            </span>
          </div>
          <p className="text-xs m-0 mb-3" style={{ color: "var(--text-muted)" }}>
            Third-party domains grounded by the models (0 output tokens spent):
          </p>

          <div className="divide-y rounded-xl border overflow-hidden" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}>
            {aggregated.citationOpportunities.slice(0, 7).map((c) => (
              <div
                key={c.domain}
                className="flex items-center justify-between px-3.5 py-2.5"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <div className="min-w-0 flex-1 pr-3">
                  <a
                    href={c.sampleUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 truncate text-xs font-semibold hover:underline no-underline"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {c.domain}
                    <ExternalLink size={10} style={{ color: "var(--text-muted)" }} />
                  </a>
                  <div className="truncate text-[11px]" style={{ color: "var(--text-muted)" }}>
                    {c.sampleKeywords.slice(0, 2).join(", ")}
                  </div>
                </div>
                <div className="text-right shrink-0 font-mono text-[11px]">
                  <div className="font-semibold" style={{ color: "var(--text-secondary)" }}>
                    {c.totalCitations}x
                  </div>
                  {c.gapCitations > 0 && (
                    <div className="text-[10px]" style={{ color: "var(--warning)" }}>
                      {c.gapCitations} {c.gapCitations === 1 ? "gap" : "gaps"}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </SurfaceCard>

        {aggregated.aggregatorLeaderboard.length > 0 && (
          <SurfaceCard className="p-5">
            <h3 className="text-sm font-bold m-0 mb-2.5">Top Review Portals (#M)</h3>
            <div className="space-y-2">
              {aggregated.aggregatorLeaderboard.slice(0, 5).map((m) => (
                <div key={m.canonicalKey} className="flex items-center justify-between text-xs">
                  <span className="truncate pr-2" style={{ color: "var(--text-secondary)" }}>
                    {m.name}{" "}
                    <span className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {m.domain ? `(${m.domain})` : ""}
                    </span>
                  </span>
                  <span className="font-mono text-[11px] shrink-0" style={{ color: "var(--text-muted)" }}>
                    {m.presencePercent}%
                  </span>
                </div>
              ))}
            </div>
          </SurfaceCard>
        )}
      </div>
    </div>
  );
}
