import { useState } from "react";
import { Link2 } from "lucide-react";
import { SegmentedGroup, StatusBadge, SurfaceCard } from "../components/Primitives.tsx";
import { VisualGuideScoreboard } from "../components/VisualGuideScoreboard.tsx";
import type { TabId } from "../constants.ts";
import {
  VISUAL_GUIDE_EXAMPLES,
  type InteractiveGuideExample,
} from "./visualGuideExamples.ts";

const MEDAL_POINTS = [100, 66, 45, 31];

export function VisualGuidePage({
  onNavigate,
}: {
  onNavigate: (tab: TabId) => void;
}) {
  const [exampleId, setExampleId] = useState<InteractiveGuideExample["id"]>("payments");
  const [highlightedNum, setHighlightedNum] = useState<number>(1);

  const ex = VISUAL_GUIDE_EXAMPLES.find((e) => e.id === exampleId) ?? VISUAL_GUIDE_EXAMPLES[0]!;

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

  return (
    <div className="space-y-8">
      {/* Clean Typographic Header (Zero Outer Box Clutter) */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between pb-2 border-b" style={{ borderColor: "var(--border-subtle)" }}>
        <div className="max-w-2xl space-y-2">
          <div
            className="text-[11px] font-bold uppercase tracking-widest"
            style={{ color: "var(--accent)" }}
          >
            MIT Open-Source Proof of Concept · 95.6% Fewer Output Tokens
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight m-0 leading-tight">
            Stop paying LLMs to write 4 long essays when integer IDs give the exact same rankings.
          </h1>
          <p
            className="text-sm leading-relaxed m-0"
            style={{ color: "var(--text-muted)" }}
          >
            LLM providers bill per generated word and per web search. FullMention runs{" "}
            <strong style={{ color: "var(--text-secondary)" }}>1 live grounded search</strong>,
            assigns each brand an integer ID once (<code>D:</code>), and ranks all 4 buyer intents (
            <code>A1..A4</code>) in 6 compact lines.
          </p>
        </div>

        <div className="shrink-0">
          <SegmentedGroup
            value={exampleId}
            onChange={(nextId) => {
              setExampleId(nextId);
              const target = VISUAL_GUIDE_EXAMPLES.find((i) => i.id === nextId)?.roster.find(
                (r) => r.isTarget
              );
              setHighlightedNum(target ? target.num : 1);
            }}
            options={VISUAL_GUIDE_EXAMPLES.map((item) => ({
              value: item.id,
              label: item.pillLabel,
            }))}
          />
        </div>
      </div>

      {/* Equal-Height 2-Column Side-by-Side Comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-stretch">
        {/* LEFT: Traditional Verbose Approach */}
        <SurfaceCard className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b" style={{ borderColor: "var(--border-subtle)" }}>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--danger)" }}>
                  Naive Approach
                </div>
                <h2 className="text-base font-bold m-0 mt-0.5">
                  4 Separate Full-Text Chats + Extractor
                </h2>
              </div>
              <StatusBadge tone="danger">{ex.oldWayCost} / keyword</StatusBadge>
            </div>

            <p className="text-xs mt-3 mb-4 leading-relaxed" style={{ color: "var(--text-muted)" }}>
              Topic: <strong style={{ color: "var(--text-secondary)" }}>&ldquo;{ex.topic}&rdquo;</strong>{" "}
              triggers {ex.oldWaySearches} separate web searches and repeats identical brand names across
              four long markdown essays:
            </p>

            <div className="divide-y rounded-xl border overflow-hidden" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}>
              {ex.oldWaySnippets.map((s, idx) => (
                <div
                  key={idx}
                  className="px-4 py-3"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-semibold truncate" style={{ color: "var(--text-primary)" }}>
                      {s.question}
                    </span>
                    <span className="font-mono text-[11px] shrink-0" style={{ color: "var(--danger)" }}>
                      {s.tokens.toLocaleString("en-US")} tok
                    </span>
                  </div>
                  <p
                    className="mt-1 mb-0 text-[11px] truncate"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {s.text}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div
            className="mt-5 rounded-xl px-4 py-3 border flex items-center justify-between gap-3 text-xs"
            style={{
              backgroundColor: "var(--danger-soft)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div>
              <div className="font-bold" style={{ color: "var(--danger)" }}>
                {ex.oldWayTokens.toLocaleString("en-US")} output tokens · {ex.oldWaySearches} searches
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                1,000 keywords across 3 models costs <strong>~$708</strong> per scan
              </div>
            </div>
            <span className="font-mono text-xs font-bold whitespace-nowrap shrink-0" style={{ color: "var(--danger)" }}>
              100% baseline
            </span>
          </div>
        </SurfaceCard>

        {/* RIGHT: FullMention 6-Line Codebook v6 */}
        <SurfaceCard highlight className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b" style={{ borderColor: "var(--border-subtle)" }}>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
                  FullMention Codebook v6
                </div>
                <h2 className="text-base font-bold m-0 mt-0.5">
                  1 Grounded Search + Integer ID Podiums
                </h2>
              </div>
              <StatusBadge tone="success">{ex.newWayCost} / keyword (-95.6%)</StatusBadge>
            </div>

            <p className="text-xs mt-3 mb-3 leading-relaxed" style={{ color: "var(--text-muted)" }}>
              Hover or click any entity ID below to trace its rank across all 4 buyer intents (
              <code>{ex.newWayTokens}</code> total output tokens):
            </p>

            {/* Clean Entity Dictionary Strip */}
            <div className="mb-3">
              <div className="text-[10px] font-mono uppercase tracking-wider mb-1.5" style={{ color: "var(--text-muted)" }}>
                D: Entity Dictionary (Declared Once)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ex.roster.map((player) => {
                  const isSelected = player.num === highlightedNum;
                  return (
                    <button
                      key={player.num}
                      type="button"
                      onClick={() => setHighlightedNum(player.num)}
                      onMouseEnter={() => setHighlightedNum(player.num)}
                      className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
                      style={{
                        backgroundColor: isSelected ? "var(--accent-soft)" : "var(--bg-elevated)",
                        borderColor: isSelected ? "var(--accent)" : "var(--border-subtle)",
                        color: isSelected ? "var(--accent)" : "var(--text-primary)",
                      }}
                    >
                      <span className="font-mono text-[11px] font-bold">#{player.num}</span>
                      <span>{player.name}</span>
                      <span className="font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>
                        #{player.role}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clean 4-Row Single-Line Podium List (Zero Wrapping Chains) */}
            <div className="divide-y rounded-xl border overflow-hidden" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}>
              {ex.podiums.map((pod) => (
                <div
                  key={pod.code}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <div className="min-w-0 flex items-center gap-2 text-xs">
                    <span className="font-mono font-bold shrink-0" style={{ color: "var(--accent)" }}>
                      {pod.code}
                    </span>
                    <span className="truncate" style={{ color: "var(--text-secondary)" }}>
                      {pod.plainQuestion}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {pod.ranks.map((num, rIdx) => {
                      const pl = ex.roster.find((x) => x.num === num);
                      const isMatch = num === highlightedNum;
                      return (
                        <button
                          key={rIdx}
                          type="button"
                          onClick={() => setHighlightedNum(num)}
                          title={pl ? `Rank ${rIdx + 1}: ${pl.name} (${pl.domain})` : ""}
                          className="rounded px-1.5 py-0.5 font-mono text-[11px] font-bold cursor-pointer transition-colors"
                          style={{
                            backgroundColor: isMatch ? "var(--accent)" : "var(--bg-surface)",
                            color: isMatch ? "var(--accent-fg)" : "var(--text-secondary)",
                          }}
                        >
                          #{num}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* 0-Token Citations Footer Row */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px]" style={{ color: "var(--text-muted)" }}>
              <span className="inline-flex items-center gap-1.5">
                <Link2 size={12} style={{ color: "var(--success)" }} />
                0-token citations from API metadata:
              </span>
              <div className="flex flex-wrap gap-1.5 font-mono">
                {ex.freeReceiptLinks.map((dom) => (
                  <span key={dom} style={{ color: "var(--text-secondary)" }}>
                    {dom}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div
            className="mt-5 rounded-xl px-4 py-3 border flex items-center justify-between gap-3 text-xs"
            style={{
              backgroundColor: "var(--success-soft)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div>
              <div className="font-bold" style={{ color: "var(--success)" }}>
                {ex.newWayTokens} output tokens · 1 search
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                1,000 keywords costs <strong>~$36-$59</strong> ($0 search fee on Gemini&apos;s 5,000/mo free tier)
              </div>
            </div>
            <span className="font-mono text-xs font-bold whitespace-nowrap shrink-0" style={{ color: "var(--success)" }}>
              -95.6% tokens
            </span>
          </div>
        </SurfaceCard>
      </div>

      <VisualGuideScoreboard
        scoreboard={scoreboard}
        selectedNum={selectedPlayer.num}
        onSelectNum={setHighlightedNum}
        onNavigate={onNavigate}
      />
    </div>
  );
}
