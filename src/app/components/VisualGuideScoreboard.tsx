import {
  ArrowRight,
  CheckCircle2,
  Coins,
  FlaskConical,
  LayoutDashboard,
  Trophy,
  Zap,
} from "lucide-react";
import type { TabId } from "../constants.ts";
import type { InteractiveGuideExample } from "../pages/visualGuideExamples.ts";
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
  activePodiumCode,
  scoreboard,
  selectedNum,
  onSelectNum,
  onNavigate,
}: {
  activePodiumCode: InteractiveGuideExample["podiums"][number]["code"];
  scoreboard: ScoredRosterItem[];
  selectedNum: number;
  onSelectNum: (num: number) => void;
  onNavigate: (tab: TabId) => void;
}) {
  return (
    <>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SurfaceCard className="lg:col-span-6 p-6">
          <div className="flex items-center gap-2">
            <Trophy size={18} style={{ color: "var(--accent)" }} />
            <h3 className="text-base font-extrabold m-0">
              How Numbers Become &ldquo;Share of Voice %&rdquo; (Like Mario Kart Points!)
            </h3>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed m-0" style={{ color: "var(--text-muted)" }}>
            Being recommended <strong>1st</strong> matters way more than being 4th. So each spot on{" "}
            <code>{activePodiumCode}</code> gets medal points:{" "}
            <strong>🥇 1st = 100 pts</strong>, <strong>🥈 2nd = 66 pts</strong>,{" "}
            <strong>🥉 3rd = 45 pts</strong>, <strong>4th = 31 pts</strong>. Review sites (like G2)
            are tracked separately so they don&apos;t steal points from real brands.
          </p>

          <div className="mt-4 space-y-2.5">
            {scoreboard.slice(0, 5).map((item, idx) => {
              const isHighlighted = item.num === selectedNum;
              return (
                <div
                  key={item.num}
                  onClick={() => onSelectNum(item.num)}
                  className="rounded-xl border px-3.5 py-2.5 cursor-pointer transition-all"
                  style={{
                    backgroundColor: isHighlighted ? "var(--accent-soft)" : "var(--bg-elevated)",
                    borderColor: isHighlighted ? "var(--accent)" : "var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold flex items-center gap-2">
                      <span
                        className="font-mono text-[11px]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        #{idx + 1}
                      </span>
                      <span style={{ color: "var(--text-primary)" }}>{item.name}</span>
                      <span
                        className="rounded px-1.5 py-0.5 font-mono text-[10px]"
                        style={{ backgroundColor: "var(--bg-surface)", color: "var(--accent)" }}
                      >
                        Jersey #{item.num}
                      </span>
                    </span>
                    <span className="font-mono font-extrabold" style={{ color: "var(--accent)" }}>
                      {item.pts} pts → {item.pct.toFixed(1)}%
                    </span>
                  </div>
                  <div
                    className="h-2 w-full rounded-full overflow-hidden"
                    style={{ backgroundColor: "var(--bg-surface)" }}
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
        </SurfaceCard>

        <SurfaceCard className="lg:col-span-6 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={18} style={{ color: "var(--success)" }} />
                <h3 className="text-base font-extrabold m-0">
                  Does the Shortcut Give the Same Answer as Real Chats?
                </h3>
              </div>
              <StatusBadge tone="success">94% – 99% Match</StatusBadge>
            </div>

            <p
              className="mt-1.5 text-xs leading-relaxed m-0"
              style={{ color: "var(--text-muted)" }}
            >
              We didn&apos;t guess — we tested it! We ran{" "}
              <strong>360 real, full-length chats</strong> across ChatGPT (
              <code>gpt-6.2-sol</code>) and Google Gemini 4 (<code>carbon</code> &amp;{" "}
              <code>hydrogen</code>) and compared the winners against our 6-line shortcut:
            </p>

            <div className="mt-4 space-y-3">
              {[
                {
                  title: "💳 Stripe (Payments & Fintech)",
                  realPct: 31.4,
                  trickPct: 31.6,
                  match: "98.7% identical market share",
                },
                {
                  title: "💻 HubSpot (B2B Software)",
                  realPct: 25.3,
                  trickPct: 23.4,
                  match: "99.1% identical market share",
                },
                {
                  title: "🧴 Sephora (Beauty Shopping)",
                  realPct: 8.4,
                  trickPct: 9.2,
                  match: "94.0% identical market share",
                },
              ].map((row) => (
                <div
                  key={row.title}
                  className="rounded-xl border p-3"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold">{row.title}</span>
                    <span
                      className="text-[11px] font-semibold"
                      style={{ color: "var(--success)" }}
                    >
                      {row.match}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-3 text-xs">
                    <div
                      className="rounded-lg px-3 py-1.5 flex items-center justify-between"
                      style={{ backgroundColor: "var(--bg-surface)" }}
                    >
                      <span style={{ color: "var(--text-muted)" }}>120 Long Chats:</span>
                      <strong className="font-mono">{row.realPct}%</strong>
                    </div>
                    <div
                      className="rounded-lg px-3 py-1.5 flex items-center justify-between border"
                      style={{
                        backgroundColor: "var(--accent-soft)",
                        borderColor: "var(--accent)",
                      }}
                    >
                      <span style={{ color: "var(--accent)" }}>6-Line Trick:</span>
                      <strong className="font-mono" style={{ color: "var(--accent)" }}>
                        {row.trickPct}%
                      </strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            className="mt-4 rounded-xl border px-3.5 py-2.5 text-xs flex items-center justify-between"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <span style={{ color: "var(--text-secondary)" }}>
              <Coins size={13} className="inline mr-1.5" style={{ color: "var(--accent)" }} />
              <strong>360 Real Chats cost $21.24</strong> →{" "}
              <strong>90 Shortcut Calls cost $1.77</strong>
            </span>
            <button
              type="button"
              onClick={() => onNavigate("ground_truth")}
              className="font-bold cursor-pointer hover:underline whitespace-nowrap"
              style={{ color: "var(--accent)", background: "transparent", border: "none" }}
            >
              Read all 360 chats →
            </button>
          </div>
        </SurfaceCard>
      </div>

      {/* 3 BIG CLEAR NEXT-STEP DOORS */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate("ground_truth")}
          className="rounded-2xl border p-5 text-left transition-all cursor-pointer group"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: "var(--success-soft)", color: "var(--success)" }}
            >
              <FlaskConical size={18} />
            </span>
            <ArrowRight size={16} style={{ color: "var(--text-muted)" }} />
          </div>
          <div className="mt-3 text-sm font-extrabold" style={{ color: "var(--text-primary)" }}>
            1. Inspect the 360 Real Chats Proof
          </div>
          <div className="mt-1 text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
            Open any keyword and compare the 4 real, unedited AI essays side-by-side with the
            6-line shortcut.
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("overview")}
          className="rounded-2xl border p-5 text-left transition-all cursor-pointer group"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <LayoutDashboard size={18} />
            </span>
            <ArrowRight size={16} style={{ color: "var(--text-muted)" }} />
          </div>
          <div className="mt-3 text-sm font-extrabold" style={{ color: "var(--text-primary)" }}>
            2. Browse 3 × 100-Keyword Dashboards
          </div>
          <div className="mt-1 text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
            Explore pre-loaded 100-keyword leaderboards &amp; citation gaps for Sephora, HubSpot,
            and Stripe.
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("runner")}
          className="rounded-2xl border p-5 text-left transition-all cursor-pointer group"
          style={{
            backgroundColor: "var(--accent-soft)",
            borderColor: "var(--accent)",
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: "var(--accent)", color: "#ffffff" }}
            >
              <Zap size={18} />
            </span>
            <ArrowRight size={16} style={{ color: "var(--accent)" }} />
          </div>
          <div className="mt-3 text-sm font-extrabold" style={{ color: "var(--text-primary)" }}>
            3. Test up to 1,000 Keywords Live (BYOK)
          </div>
          <div className="mt-1 text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Paste your own OpenAI or Gemini key in browser RAM (never stored on any server) and
            test your own brand.
          </div>
        </button>
      </div>
    </>
  );
}
