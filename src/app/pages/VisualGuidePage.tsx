import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  FlaskConical,
  LayoutDashboard,
  Link2,
  MessageSquare,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { SavingsPill, StatusBadge, SurfaceCard } from "../components/Primitives.tsx";
import type { TabId } from "../constants.ts";
import {
  VISUAL_GUIDE_EXAMPLES,
  type InteractiveGuideExample,
} from "./visualGuideExamples.ts";

const MEDAL_POINTS = [100, 66, 45, 31];
const MEDAL_LABELS = ["🥇 1st (100 pts)", "🥈 2nd (66 pts)", "🥉 3rd (45 pts)", "4th (31 pts)"];

export function VisualGuidePage({
  onNavigate,
}: {
  onNavigate: (tab: TabId) => void;
}) {
  const [exampleId, setExampleId] = useState<InteractiveGuideExample["id"]>("payments");
  const [highlightedNum, setHighlightedNum] = useState<number>(1);
  const [activePodiumIdx, setActivePodiumIdx] = useState<number>(0);

  const ex = VISUAL_GUIDE_EXAMPLES.find((e) => e.id === exampleId) ?? VISUAL_GUIDE_EXAMPLES[0]!;

  // Calculate simple points scoreboard across all 4 questions (only Brands + Stores compete!)
  const pointsMap = new Map<number, number>();
  let totalCommercialPoints = 0;

  for (const pod of ex.podiums) {
    pod.ranks.forEach((num, idx) => {
      const player = ex.roster.find((r) => r.num === num);
      if (!player || player.role === "M") return;
      const pts = MEDAL_POINTS[idx] ?? 20;
      pointsMap.set(num, (pointsMap.get(num) ?? 0) + pts);
      totalCommercialPoints += pts;
    });
  }

  const scoreboard = ex.roster
    .filter((r) => r.role !== "M")
    .map((r) => {
      const pts = pointsMap.get(r.num) ?? 0;
      const pct = totalCommercialPoints > 0 ? (pts / totalCommercialPoints) * 100 : 0;
      return { ...r, pts, pct };
    })
    .sort((a, b) => b.pts - a.pts);

  const selectedPlayer = ex.roster.find((r) => r.num === highlightedNum) ?? ex.roster[0]!;
  const activePodium = ex.podiums[activePodiumIdx] ?? ex.podiums[0]!;

  return (
    <div className="space-y-8">
      {/* HERO: 15-SECOND EXPLANATION FOR ANY HUMAN */}
      <SurfaceCard highlight className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <StatusBadge tone="accent">
            <Sparkles size={12} /> Visual Guide · Understand It in 15 Seconds
          </StatusBadge>
          <SavingsPill text="95.6% Fewer AI Words · Same Winners" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight m-0 leading-tight">
          Why pay AI to write 4 long essays when{" "}
          <span style={{ color: "var(--accent)" }}>jersey numbers</span> give the exact same
          scoreboard?
        </h1>

        <p
          className="mt-3 max-w-3xl text-sm sm:text-base leading-relaxed m-0"
          style={{ color: "var(--text-secondary)" }}
        >
          Imagine you want to know how often ChatGPT and Google Gemini recommend your business.{" "}
          <strong> AI charges you for every single word it writes.</strong> Asking 4 buyer questions
          the normal way forces AI to write 4 giant essays. FullMention asks AI to do{" "}
          <strong>1 live web search</strong>, give each brand a{" "}
          <strong>number (#1, #2, #3...)</strong>, and answer all 4 questions using just those
          numbers.
        </p>

        {/* Interactive Topic Picker */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span
            className="text-xs font-bold uppercase tracking-wider mr-1"
            style={{ color: "var(--text-muted)" }}
          >
            Pick a live example:
          </span>
          {VISUAL_GUIDE_EXAMPLES.map((item) => {
            const active = item.id === exampleId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setExampleId(item.id);
                  const target = item.roster.find((r) => r.isTarget);
                  setHighlightedNum(target ? target.num : 1);
                }}
                className="rounded-xl border px-3.5 py-2 text-xs font-bold transition-all cursor-pointer"
                style={{
                  backgroundColor: active ? "var(--accent)" : "var(--bg-elevated)",
                  borderColor: active ? "var(--accent)" : "var(--border-subtle)",
                  color: active ? "#ffffff" : "var(--text-primary)",
                }}
              >
                {item.pillLabel}
              </button>
            );
          })}
        </div>
      </SurfaceCard>

      {/* VISUAL SIDE-BY-SIDE: 4 LONG ESSAYS vs. THE JERSEY-NUMBER TRICK */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT: THE OLD EXPENSIVE WAY */}
        <div
          className="lg:col-span-5 rounded-2xl border p-6 flex flex-col justify-between"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <StatusBadge tone="danger">❌ The Old Expensive Way</StatusBadge>
              <span className="font-mono text-xs font-bold" style={{ color: "var(--danger)" }}>
                {ex.oldWayCost} / keyword
              </span>
            </div>

            <h2 className="text-lg font-extrabold mt-3 mb-1">
              4 Separate Chats = 4 Giant Walls of Text
            </h2>
            <p className="text-xs m-0" style={{ color: "var(--text-muted)" }}>
              For <em>&ldquo;{ex.topic}&rdquo;</em>, AI searches the web{" "}
              <strong>{ex.oldWaySearches} times</strong> and repeats the same brand names inside
              thousands of fluffy words:
            </p>

            <div className="mt-4 space-y-2.5">
              {ex.oldWaySnippets.map((s, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border p-3"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span
                      className="inline-flex items-center gap-1.5"
                      style={{ color: "var(--text-primary)" }}
                    >
                      <MessageSquare size={12} style={{ color: "var(--danger)" }} />
                      {s.question}
                    </span>
                    <span
                      className="font-mono text-[11px] shrink-0"
                      style={{ color: "var(--danger)" }}
                    >
                      {s.tokens.toLocaleString("en-US")} tok
                    </span>
                  </div>
                  <p
                    className="mt-1.5 mb-0 text-[11px] leading-relaxed line-clamp-2"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {s.text}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div
            className="mt-5 rounded-xl border p-3.5"
            style={{
              backgroundColor: "var(--danger-soft)",
              borderColor: "var(--danger)",
            }}
          >
            <div
              className="flex items-center justify-between text-xs font-extrabold"
              style={{ color: "var(--danger)" }}
            >
              <span>Total Billable Words Generated</span>
              <span className="font-mono">{ex.oldWayTokens.toLocaleString("en-US")} tokens</span>
            </div>
            <div
              className="mt-2 h-3 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: "var(--bg-surface)" }}
            >
              <div
                className="h-full w-full rounded-full"
                style={{ backgroundColor: "var(--danger)" }}
              />
            </div>
            <div className="mt-1.5 text-[11px]" style={{ color: "var(--text-secondary)" }}>
              At 1,000 keywords × 3 AIs, this costs <strong>~$708</strong> for a single check!
            </div>
          </div>
        </div>

        {/* RIGHT: THE FULLMENTION JERSEY-NUMBER TRICK */}
        <div
          className="lg:col-span-7 rounded-2xl border p-6 flex flex-col justify-between"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--accent)",
          }}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <StatusBadge tone="success">✅ The FullMention Trick</StatusBadge>
              <span
                className="font-mono text-xs font-extrabold whitespace-nowrap"
                style={{ color: "var(--success)" }}
              >
                {ex.newWayCost} / keyword (-95%)
              </span>
            </div>

            <h2 className="text-lg font-extrabold mt-3 mb-1">
              1 Web Search + Jersey Numbers = 6 Tiny Lines
            </h2>
            <p className="text-xs m-0" style={{ color: "var(--text-muted)" }}>
              Click any <strong>numbered jersey</strong> below to see how AI packs all 4 answers
              into <strong>{ex.newWayTokens} tokens</strong> instead of{" "}
              {ex.oldWayTokens.toLocaleString("en-US")}:
            </p>

            {/* STEP 1: THE TEAM ROSTER (D:) */}
            <div
              className="mt-4 rounded-xl border p-3.5"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className="text-xs font-extrabold uppercase tracking-wider"
                  style={{ color: "var(--accent)" }}
                >
                  Step 1 · Give Every Brand a Number Once (Line D:)
                </span>
                <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  Click a player to highlight it
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {ex.roster.map((player) => {
                  const isSelected = player.num === highlightedNum;
                  return (
                    <button
                      key={player.num}
                      type="button"
                      onClick={() => setHighlightedNum(player.num)}
                      onMouseEnter={() => setHighlightedNum(player.num)}
                      className="inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer"
                      style={{
                        backgroundColor: isSelected ? "var(--accent)" : "var(--bg-surface)",
                        borderColor: isSelected ? "var(--accent)" : "var(--border-subtle)",
                        color: isSelected ? "#ffffff" : "var(--text-primary)",
                        transform: isSelected ? "scale(1.03)" : "none",
                      }}
                    >
                      <span
                        className="inline-flex h-5 w-5 items-center justify-center rounded-md font-mono text-[11px] font-extrabold"
                        style={{
                          backgroundColor: isSelected
                            ? "rgba(255,255,255,0.22)"
                            : "var(--accent-soft)",
                          color: isSelected ? "#ffffff" : "var(--accent)",
                        }}
                      >
                        #{player.num}
                      </span>
                      <span>{player.name}</span>
                      <span className="text-[10px] opacity-80 font-normal">
                        ({player.rolePlain})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* STEP 2: THE 4 NUMBER PODIUMS (A1..A4) */}
            <div
              className="mt-3 rounded-xl border p-3.5"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className="text-xs font-extrabold uppercase tracking-wider"
                  style={{ color: "var(--accent)" }}
                >
                  Step 2 · Rank All 4 Questions Using Only Numbers (A1..A4)
                </span>
                <span className="font-mono text-[11px]" style={{ color: "var(--success)" }}>
                  Just 7 chars per answer!
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ex.podiums.map((pod, pIdx) => {
                  const isPodActive = pIdx === activePodiumIdx;
                  return (
                    <div
                      key={pod.code}
                      onClick={() => setActivePodiumIdx(pIdx)}
                      className="rounded-xl border p-2.5 cursor-pointer transition-colors"
                      style={{
                        backgroundColor: isPodActive ? "var(--bg-surface)" : "transparent",
                        borderColor: isPodActive ? "var(--accent)" : "var(--border-subtle)",
                      }}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold mb-1.5">
                        <span>
                          <span className="font-mono mr-1" style={{ color: "var(--accent)" }}>
                            {pod.code}:
                          </span>
                          {pod.plainQuestion}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 flex-wrap">
                        {pod.ranks.map((num, rIdx) => {
                          const pl = ex.roster.find((x) => x.num === num);
                          const isMatch = num === highlightedNum;
                          return (
                            <span key={rIdx} className="inline-flex items-center gap-1">
                              <span
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setHighlightedNum(num);
                                }}
                                title={
                                  pl ? `#${num} = ${pl.name} (${MEDAL_LABELS[rIdx]})` : ""
                                }
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-mono text-xs font-extrabold transition-all"
                                style={{
                                  backgroundColor: isMatch
                                    ? "var(--accent)"
                                    : "var(--bg-elevated)",
                                  color: isMatch ? "#ffffff" : "var(--text-primary)",
                                  border: "1px solid var(--border-subtle)",
                                }}
                              >
                                #{num}
                                <span className="font-sans text-[10px] font-semibold">
                                  {pl?.name.split(" ")[0]}
                                </span>
                              </span>
                              {rIdx < pod.ranks.length - 1 && (
                                <span
                                  className="text-[10px]"
                                  style={{ color: "var(--text-muted)" }}
                                >
                                  &gt;
                                </span>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* STEP 3: FREE RECEIPT LINKS */}
            <div
              className="mt-3 rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="flex items-center gap-2 text-xs">
                <Link2 size={14} style={{ color: "var(--success)" }} />
                <span>
                  <strong>Step 3 · Free Website Links:</strong> Read straight from the search
                  receipt (<strong>0 AI words typed!</strong>)
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ex.freeReceiptLinks.map((dom) => (
                  <span
                    key={dom}
                    className="rounded-md border px-2 py-0.5 font-mono text-[10px]"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--accent)",
                    }}
                  >
                    {dom}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div
            className="mt-5 rounded-xl border p-3.5"
            style={{
              backgroundColor: "var(--success-soft)",
              borderColor: "var(--success)",
            }}
          >
            <div
              className="flex items-center justify-between text-xs font-extrabold"
              style={{ color: "var(--success)" }}
            >
              <span>Total Billable Words Generated (95.6% Less!)</span>
              <span className="font-mono">{ex.newWayTokens} tokens</span>
            </div>
            <div
              className="mt-2 h-3 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: "var(--bg-surface)" }}
            >
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(4, Math.round((ex.newWayTokens / ex.oldWayTokens) * 100))}%`,
                  backgroundColor: "var(--success)",
                }}
              />
            </div>
            <div className="mt-1.5 text-[11px]" style={{ color: "var(--text-secondary)" }}>
              Plus: Google gives your API key <strong>5,000 free searches/month</strong> — enough
              for 1,000 keywords on Gemini 4!
            </div>
          </div>
        </div>
      </div>

      {/* HOW POINTS TURN INTO "SHARE OF VOICE %" + REAL 360-CHAT PROOF */}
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
            <code>{activePodium.code}</code> gets medal points:{" "}
            <strong>🥇 1st = 100 pts</strong>, <strong>🥈 2nd = 66 pts</strong>,{" "}
            <strong>🥉 3rd = 45 pts</strong>, <strong>4th = 31 pts</strong>. Review sites (like G2)
            are tracked separately so they don&apos;t steal points from real brands.
          </p>

          <div className="mt-4 space-y-2.5">
            {scoreboard.slice(0, 5).map((item, idx) => {
              const isHighlighted = item.num === selectedPlayer.num;
              return (
                <div
                  key={item.num}
                  onClick={() => setHighlightedNum(item.num)}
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
                    <span
                      className="font-mono font-extrabold"
                      style={{ color: "var(--accent)" }}
                    >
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
    </div>
  );
}
