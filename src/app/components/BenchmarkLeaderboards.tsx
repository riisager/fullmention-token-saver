import { ExternalLink } from "lucide-react";
import type { AggregatedBenchmark } from "../../core/index.ts";
import { ROLE_UI } from "../constants.ts";
import { StatusBadge, SurfaceCard } from "./Primitives.tsx";

export function BenchmarkLeaderboards({
  aggregated,
}: {
  aggregated: AggregatedBenchmark;
}) {
  return (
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
                    style={item.isTarget ? { backgroundColor: "var(--accent-soft)" } : undefined}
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
          <h3 className="text-base font-bold m-0">0-Token Grounding Sources &amp; Citation Gaps</h3>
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
            <h3 className="text-sm font-bold m-0">Top Review Portals &amp; Marketplaces (#M)</h3>
            <div className="mt-3 space-y-2">
              {aggregated.aggregatorLeaderboard.slice(0, 5).map((m) => (
                <div key={m.canonicalKey} className="flex items-center justify-between text-xs">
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
                <div key={a.canonicalKey} className="flex items-center justify-between text-xs">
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
  );
}
