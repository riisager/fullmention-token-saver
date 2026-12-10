import { ArrowRight } from "lucide-react";
import type { TabId } from "../constants.ts";
import { StatusBadge, SurfaceCard } from "./Primitives.tsx";

export interface ScoredRosterItem {
  num: number;
  name: string;
  role: string;
  rolePlain: string;
  isTarget?: boolean;
  pts: number;
  pct: number;
}

export function VisualGuideScoreboard({
  scoreboard,
  selectedNum,
  onSelectNum,
  onNavigate,
}: {
  scoreboard: ScoredRosterItem[];
  selectedNum: number;
  onSelectNum: (num: number) => void;
  onNavigate: (tab: TabId) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-stretch">
      {/* Left: Rank-Decay Share of Voice Scoreboard */}
      <SurfaceCard className="p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <h3 className="text-base font-bold m-0">
              How Rank Positions Become Share of Voice %
            </h3>
            <span className="font-mono text-[11px] whitespace-nowrap shrink-0" style={{ color: "var(--text-muted)" }}>
              #B + #P Share
            </span>
          </div>
          <p className="text-xs leading-relaxed m-0 mb-4" style={{ color: "var(--text-muted)" }}>
            Ranking 1st carries far more buyer weight than 4th (<code>1st = 100</code>,{" "}
            <code>2nd = 66</code>, <code>3rd = 45</code>, <code>4th = 31</code>). Review portals (
            <code>#M</code>) are scored separately so directories never dilute brand Share of Voice.
          </p>

          <div className="space-y-2.5">
            {scoreboard.slice(0, 5).map((item, idx) => {
              const isHighlighted = item.num === selectedNum;
              return (
                <div
                  key={item.num}
                  onClick={() => onSelectNum(item.num)}
                  className="rounded-xl px-3.5 py-2.5 border cursor-pointer transition-colors"
                  style={{
                    backgroundColor: isHighlighted ? "var(--bg-elevated)" : "transparent",
                    borderColor: isHighlighted ? "var(--border-strong)" : "var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold flex items-center gap-2">
                      <span className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                        {idx + 1}.
                      </span>
                      <span style={{ color: "var(--text-primary)" }}>{item.name}</span>
                      <span className="font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>
                        #{item.num}
                      </span>
                    </span>
                    <span className="font-mono font-bold" style={{ color: "var(--text-primary)" }}>
                      {item.pct.toFixed(1)}%
                    </span>
                  </div>
                  <div
                    className="h-1.5 w-full rounded-full overflow-hidden"
                    style={{ backgroundColor: "var(--bg-elevated)" }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, item.pct * 2)}%`,
                        backgroundColor: isHighlighted ? "var(--accent)" : "var(--text-muted)",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </SurfaceCard>

      {/* Right: Empirical 360-Chat Accuracy + Clean Next Steps */}
      <SurfaceCard className="p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <h3 className="text-base font-bold m-0">
              Validated Against 360 Unconstrained Real Chats
            </h3>
            <StatusBadge tone="success">94.0% - 99.1% Cosine</StatusBadge>
          </div>
          <p className="text-xs leading-relaxed m-0 mb-4" style={{ color: "var(--text-muted)" }}>
            Tested head-to-head against 360 full-length consumer conversations across GPT-6.2 Sol,
            Gemini 4 Carbon, and Gemini 4 Hydrogen ($21.24 full chats vs. $1.77 Codebook v6):
          </p>

          <div className="data-table-region">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Industry</th>
                  <th style={{ textAlign: "right" }}>120 Real Chats</th>
                  <th style={{ textAlign: "right" }}>Codebook v6</th>
                  <th style={{ textAlign: "right" }}>Cosine</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { name: "Stripe · Fintech", real: "31.4%", v6: "31.6%", cos: "98.7%" },
                  { name: "HubSpot · B2B SaaS", real: "25.3%", v6: "23.4%", cos: "99.1%" },
                  { name: "Sephora · Retail", real: "8.4%", v6: "9.2%", cos: "94.0%" },
                ].map((r) => (
                  <tr key={r.name}>
                    <td className="font-semibold text-xs" style={{ color: "var(--text-primary)" }}>
                      {r.name}
                    </td>
                    <td className="font-mono text-xs" style={{ textAlign: "right" }}>
                      {r.real}
                    </td>
                    <td
                      className="font-mono text-xs font-bold"
                      style={{ textAlign: "right", color: "var(--accent)" }}
                    >
                      {r.v6}
                    </td>
                    <td
                      className="font-mono text-xs font-semibold"
                      style={{ textAlign: "right", color: "var(--success)" }}
                    >
                      {r.cos}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onNavigate("runner")}
            className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
          >
            Run Your Keywords (BYOK)
            <ArrowRight size={14} />
          </button>
          <button
            type="button"
            onClick={() => onNavigate("overview")}
            className="inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold cursor-pointer transition-colors"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          >
            Browse 900 Live API Probes
          </button>
        </div>
      </SurfaceCard>
    </div>
  );
}
