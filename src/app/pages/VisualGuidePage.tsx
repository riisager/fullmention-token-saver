import { useState } from "react";
import { Link2, MessageSquare, Sparkles } from "lucide-react";
import { SavingsPill, StatusBadge, SurfaceCard } from "../components/Primitives.tsx";
import { VisualGuideScoreboard } from "../components/VisualGuideScoreboard.tsx";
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
          <strong>AI charges you for every single word it writes.</strong> Asking 4 buyer questions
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
                                title={pl ? `#${num} = ${pl.name} (${MEDAL_LABELS[rIdx]})` : ""}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-mono text-xs font-extrabold transition-all"
                                style={{
                                  backgroundColor: isMatch ? "var(--accent)" : "var(--bg-elevated)",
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

      <VisualGuideScoreboard
        activePodiumCode={activePodium.code}
        scoreboard={scoreboard}
        selectedNum={selectedPlayer.num}
        onSelectNum={setHighlightedNum}
        onNavigate={onNavigate}
      />
    </div>
  );
}
