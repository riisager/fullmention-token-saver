import { useState } from "react";
import { ArrowUpRight, CheckCircle2, Copy, Search } from "lucide-react";
import type { GroundTruthValidationPair } from "../../benchmarks/index.ts";
import type { BuyerAngleId, ProbeResultRow } from "../../core/index.ts";
import { ANGLE_LABELS, CHANNEL_UI } from "../constants.ts";
import { FullChatDeepDivePanel } from "./FullChatDeepDivePanel.tsx";
import { SavingsPill, SlideOverDrawer } from "./Primitives.tsx";

export function CodebookDrawer({
  row,
  gtPair,
  country,
  hasProviderKey,
  isRunningDeepDive,
  onRunDeepDive,
  onOpenRunnerTab,
  onClose,
}: {
  row: ProbeResultRow | null;
  gtPair?: GroundTruthValidationPair | null;
  country: string;
  hasProviderKey: boolean;
  isRunningDeepDive: boolean;
  onRunDeepDive: (row: ProbeResultRow, angle: BuyerAngleId) => void;
  onOpenRunnerTab: () => void;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (text: string) => {
    void navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <SlideOverDrawer
      open={Boolean(row)}
      onClose={onClose}
      title={row ? row.keyword : ""}
      subtitle={
        row ? (
          <span>
            {CHANNEL_UI[row.channel].label} ({row.model}) · Cluster: {row.cluster} · Target SoV:{" "}
            <strong style={{ color: "var(--accent)" }}>
              {row.targetCommercialSov.toFixed(1)}%
            </strong>
          </span>
        ) : undefined
      }
    >
      {row && (
        <div className="space-y-6">
          {/* Raw 6-Line Codebook Payload + Exact Token Economics */}
          <div
            className="rounded-2xl border p-4"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--accent)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span
                className="text-xs font-extrabold uppercase tracking-wider"
                style={{ color: "var(--accent)" }}
              >
                Raw 6-Line LLM Output ({row.outputTokens} Output Tokens)
              </span>
              <div className="flex items-center gap-2">
                <SavingsPill text="vs. ~3,400 Naive Tokens (-95%)" />
                <button
                  type="button"
                  onClick={() => handleCopy(row.rawText)}
                  className="inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <Copy size={11} />
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>

            <pre
              className="m-0 whitespace-pre-wrap [overflow-wrap:anywhere] rounded-xl border p-3.5 font-mono text-xs leading-relaxed"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--success)",
              }}
            >
              {row.rawText}
            </pre>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 text-[11px]">
              <div
                className="rounded-lg px-2.5 py-1.5"
                style={{ backgroundColor: "var(--bg-surface)" }}
              >
                <div style={{ color: "var(--text-muted)" }}>Input / Cached</div>
                <div className="font-mono font-bold">
                  {row.inputTokens} / {row.cachedTokens}
                </div>
              </div>
              <div
                className="rounded-lg px-2.5 py-1.5"
                style={{ backgroundColor: "var(--bg-surface)" }}
              >
                <div style={{ color: "var(--text-muted)" }}>Output / Thought</div>
                <div className="font-mono font-bold">
                  {row.outputTokens} / {row.thoughtTokens}
                </div>
              </div>
              <div
                className="rounded-lg px-2.5 py-1.5"
                style={{ backgroundColor: "var(--bg-surface)" }}
              >
                <div style={{ color: "var(--text-muted)" }}>Web Searches</div>
                <div className="font-mono font-bold">{row.searchCalls} call</div>
              </div>
              <div
                className="rounded-lg px-2.5 py-1.5"
                style={{ backgroundColor: "var(--bg-surface)" }}
              >
                <div style={{ color: "var(--text-muted)" }}>Actual Probe Cost</div>
                <div className="font-mono font-bold" style={{ color: "var(--accent)" }}>
                  ${row.costUsd.toFixed(4)}
                </div>
              </div>
            </div>
          </div>

          {/* Decoded 4 Buyer Angles */}
          <div>
            <h4
              className="text-xs font-bold uppercase tracking-wider m-0"
              style={{ color: "var(--text-muted)" }}
            >
              Decoded 4 Simulated Buyer Prompts (A1..A4)
            </h4>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {Object.entries(row.angles).map(([angleKey, cKeys]) => (
                <div
                  key={angleKey}
                  className="rounded-xl border p-3.5"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="text-xs font-bold" style={{ color: "var(--accent)" }}>
                    {ANGLE_LABELS[angleKey] ?? angleKey}
                  </div>
                  <ol className="mt-2 space-y-1 p-0 list-none text-xs">
                    {cKeys.map((ck, i) => {
                      const found = row.entities.find((e) => e.canonicalKey === ck);
                      return (
                        <li key={ck} className="flex items-center justify-between gap-2">
                          <span className="truncate">
                            <span
                              className="mr-1.5 font-mono"
                              style={{ color: "var(--text-muted)" }}
                            >
                              {i + 1}.
                            </span>
                            <span
                              style={{
                                color: found?.isTarget ? "var(--accent)" : "var(--text-primary)",
                                fontWeight: found?.isTarget ? 700 : 500,
                              }}
                            >
                              {found?.name ?? ck}
                            </span>
                          </span>
                          {found?.domain && (
                            <span
                              className="font-mono text-[10px] shrink-0"
                              style={{ color: "var(--text-muted)" }}
                            >
                              {found.domain}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ))}
            </div>
          </div>

          <FullChatDeepDivePanel
            row={row}
            gtPair={gtPair}
            country={country}
            hasProviderKey={hasProviderKey}
            isRunningDeepDive={isRunningDeepDive}
            onRunDeepDive={onRunDeepDive}
            onOpenRunnerTab={onOpenRunnerTab}
            onCloseDrawer={onClose}
          />

          {/* Fan-Out Queries & 0-Token Grounding Sources */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div
              className="rounded-xl border p-4"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div
                className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
                style={{ color: "var(--text-muted)" }}
              >
                <Search size={13} style={{ color: "var(--accent)" }} />
                AI Fan-Out Search Queries
              </div>
              <ul className="mt-2 space-y-1.5 p-0 list-none text-xs">
                {row.fanoutQueries.map((fq, idx) => (
                  <li
                    key={idx}
                    className="rounded-lg px-2.5 py-1.5 font-mono"
                    style={{ backgroundColor: "var(--bg-surface)" }}
                  >
                    &ldquo;{fq}&rdquo;
                  </li>
                ))}
              </ul>
            </div>

            <div
              className="rounded-xl border p-4"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div
                className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
                style={{ color: "var(--text-muted)" }}
              >
                <ArrowUpRight size={13} style={{ color: "var(--success)" }} />
                0-Token Grounding Citations
              </div>
              <ul className="mt-2 space-y-1.5 p-0 list-none text-xs">
                {row.citedSources.map((src, idx) => (
                  <li
                    key={idx}
                    className="rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2"
                    style={{ backgroundColor: "var(--bg-surface)" }}
                  >
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="truncate font-semibold hover:underline"
                      style={{ color: "var(--accent)" }}
                    >
                      {src.title || src.domain}
                    </a>
                    <CheckCircle2
                      size={12}
                      className="shrink-0"
                      style={{ color: "var(--success)" }}
                    />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </SlideOverDrawer>
  );
}
