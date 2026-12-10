import { CheckCircle2, MessageSquareText } from "lucide-react";
import type { GroundTruthValidationPair } from "../../benchmarks/index.ts";
import { CHANNEL_UI } from "../constants.ts";
import { SavingsPill, SlideOverDrawer } from "./Primitives.tsx";

const ANGLE_TITLE: Record<string, string> = {
  A1: "P1 · Mainstream Best-Overall",
  A2: "P2 · Best Value / Budget / Small Team",
  A3: "P3 · Pro / Enterprise / Highest Quality",
  A4: "P4 · Ready-to-Buy / Trusted Websites",
};

export function GroundTruthPairDrawer({
  pair,
  onClose,
}: {
  pair: GroundTruthValidationPair | null;
  onClose: () => void;
}) {
  return (
    <SlideOverDrawer
      open={Boolean(pair)}
      onClose={onClose}
      title={pair ? pair.keyword : ""}
      subtitle={
        pair ? (
          <span>
            {pair.groupName} · {CHANNEL_UI[pair.channel].label} ({pair.model}) · 4 Real Chats SoV:{" "}
            <strong>{pair.gtTargetSov}%</strong> vs. Codebook v6:{" "}
            <strong style={{ color: "var(--accent)" }}>{pair.cbTargetSov}%</strong>
          </span>
        ) : undefined
      }
    >
      {pair && (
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
                1 Single Codebook v6 Call ({pair.cbOutputTokens} Text Output Tokens · $
                {pair.cbCostUsd.toFixed(4)})
              </span>
              <SavingsPill
                text={`${Math.round(
                  (1 - pair.cbOutputTokens / Math.max(1, pair.gtTotalOutputTokens)) * 100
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
              {pair.cbRawText}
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
                {pair.gtTotalOutputTokens.toLocaleString("en-US")} Gen Tokens · $
                {pair.gtTotalCostUsd.toFixed(3)})
              </h4>
            </div>

            <div className="space-y-3">
              {pair.gtChats.map((ch) => (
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
                    <span className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                      {ch.outputTokens} text + {ch.thoughtTokens} thought tok
                    </span>
                  </div>
                  <div className="mt-1.5 text-[11px] italic" style={{ color: "var(--text-muted)" }}>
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
                        <span className="font-mono text-[10px]" style={{ color: "var(--accent)" }}>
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

          {pair.cbCitedSources.length > 0 && (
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
                {pair.cbCitedSources.slice(0, 8).map((s, i) => (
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
  );
}
