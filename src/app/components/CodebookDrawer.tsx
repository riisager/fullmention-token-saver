import { useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  MessageSquareText,
  Search,
  Sparkles,
} from "lucide-react";
import type { GroundTruthValidationPair } from "../../benchmarks/index.ts";
import {
  ALL_BUYER_ANGLES,
  buildNaturalBuyerPrompt,
  type BuyerAngleId,
  type ProbeResultRow,
} from "../../core/index.ts";
import { ANGLE_LABELS, CHANNEL_UI } from "../constants.ts";
import { SavingsPill, SegmentedGroup, SlideOverDrawer, StatusBadge } from "./Primitives.tsx";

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
  const [copiedChat, setCopiedChat] = useState(false);
  const [selectedAngle, setSelectedAngle] = useState<BuyerAngleId>("A1");

  const handleCopy = (text: string) => {
    void navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleCopyChat = (text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedChat(true);
    window.setTimeout(() => setCopiedChat(false), 1800);
  };

  const liveFullChat = row?.fullChats?.find((c) => c.angle === selectedAngle) ?? null;
  const gtChat = gtPair?.gtChats?.find((c) => c.angle === selectedAngle) ?? null;
  const previewPrompt = row
    ? liveFullChat?.buyerPrompt ??
      gtChat?.prompt ??
      buildNaturalBuyerPrompt(row.keyword, row.intent, selectedAngle, country, "English")
    : "";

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
              className="m-0 overflow-x-auto whitespace-pre-wrap rounded-xl border p-3.5 font-mono text-xs leading-relaxed"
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

          {/* Stage-2 Qualitative Full-Chat Context Deep Dive (98% Radar + 2% Microscope) */}
          <div
            className="rounded-2xl border p-4 space-y-3"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider"
                    style={{ color: "var(--accent)" }}
                  >
                    <MessageSquareText size={14} />
                    Stage 2 · Full-Chat Context Deep Dive
                  </span>
                  <StatusBadge tone="accent">Hybrid Radar + Microscope</StatusBadge>
                </div>
                <p className="text-xs m-0 mt-1 leading-relaxed" style={{ color: "var(--text-muted)" }}>
                  Codebook v6 gives you the fast macro rankings (-95.6% tokens). Run an
                  unconstrained full-text chat on key gap keywords to audit <strong>why</strong>{" "}
                  competitors win, brand framing, and factual claims (saved into JSON export).
                </p>
              </div>

              <SegmentedGroup
                value={selectedAngle}
                onChange={(v) => setSelectedAngle(v as BuyerAngleId)}
                options={ALL_BUYER_ANGLES.map((a) => ({ value: a, label: a }))}
              />
            </div>

            <div
              className="rounded-xl border px-3 py-2 text-xs font-mono"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
            >
              <span style={{ color: "var(--text-muted)" }}>Buyer Prompt ({selectedAngle}): </span>
              &ldquo;{previewPrompt}&rdquo;
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {hasProviderKey ? (
                <button
                  type="button"
                  disabled={isRunningDeepDive}
                  onClick={() => onRunDeepDive(row, selectedAngle)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold text-white cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {isRunningDeepDive ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      Running Live Unconstrained Chat on {CHANNEL_UI[row.channel].label}...
                    </>
                  ) : (
                    <>
                      <Sparkles size={13} />
                      {liveFullChat
                        ? `Re-Run Live Full-Chat (${selectedAngle})`
                        : `Run Live Full-Chat Deep Dive (${selectedAngle})`}
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenRunnerTab();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--accent)",
                    color: "var(--accent)",
                  }}
                >
                  <KeyRound size={13} />
                  Add {CHANNEL_UI[row.channel].provider === "openai" ? "OpenAI" : "Gemini"} Key in
                  RAM to Run Live Full-Chat
                </button>
              )}

              {(liveFullChat || gtChat) && (
                <button
                  type="button"
                  onClick={() =>
                    handleCopyChat(liveFullChat ? liveFullChat.responseText : gtChat!.answerExcerpt)
                  }
                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <Copy size={11} />
                  {copiedChat ? "Copied Chat" : "Copy Full Chat"}
                </button>
              )}
            </div>

            {liveFullChat ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <StatusBadge tone="success">
                    Live Captured Full-Chat · Included in Export JSON
                  </StatusBadge>
                  <span className="font-mono" style={{ color: "var(--text-muted)" }}>
                    {liveFullChat.outputTokens.toLocaleString("en-US")} out tok ·{" "}
                    {liveFullChat.searchCalls} searches · ${liveFullChat.costUsd.toFixed(4)}
                  </span>
                </div>
                <pre
                  className="m-0 max-h-80 overflow-y-auto whitespace-pre-wrap rounded-xl border p-3.5 font-sans text-xs leading-relaxed"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                >
                  {liveFullChat.responseText}
                </pre>
              </div>
            ) : gtChat ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <StatusBadge tone="neutral">
                    Pre-Captured 360-Chat Ground-Truth Transcript ({selectedAngle})
                  </StatusBadge>
                  <span className="font-mono" style={{ color: "var(--text-muted)" }}>
                    {gtChat.outputTokens.toLocaleString("en-US")} unconstrained output tokens
                  </span>
                </div>
                <pre
                  className="m-0 max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl border p-3.5 font-sans text-xs leading-relaxed"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {gtChat.answerExcerpt}
                </pre>
              </div>
            ) : null}
          </div>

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
