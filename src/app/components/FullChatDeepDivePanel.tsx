import { useState } from "react";
import { Copy, KeyRound, Loader2, MessageSquareText, Sparkles } from "lucide-react";
import type { GroundTruthValidationPair } from "../../benchmarks/index.ts";
import {
  ALL_BUYER_ANGLES,
  buildNaturalBuyerPrompt,
  type BuyerAngleId,
  type ProbeResultRow,
} from "../../core/index.ts";
import { CHANNEL_UI } from "../constants.ts";
import { SegmentedGroup, StatusBadge } from "./Primitives.tsx";

export function FullChatDeepDivePanel({
  row,
  gtPair,
  country,
  hasProviderKey,
  isRunningDeepDive,
  onRunDeepDive,
  onOpenRunnerTab,
  onCloseDrawer,
}: {
  row: ProbeResultRow;
  gtPair?: GroundTruthValidationPair | null;
  country: string;
  hasProviderKey: boolean;
  isRunningDeepDive: boolean;
  onRunDeepDive: (row: ProbeResultRow, angle: BuyerAngleId) => void;
  onOpenRunnerTab: () => void;
  onCloseDrawer: () => void;
}) {
  const [selectedAngle, setSelectedAngle] = useState<BuyerAngleId>("A1");
  const [copiedChat, setCopiedChat] = useState(false);

  const liveFullChat = row.fullChats?.find((c) => c.angle === selectedAngle) ?? null;
  const gtChat = gtPair?.gtChats?.find((c) => c.angle === selectedAngle) ?? null;
  const previewPrompt =
    liveFullChat?.buyerPrompt ??
    gtChat?.prompt ??
    buildNaturalBuyerPrompt(row.keyword, row.intent, selectedAngle, country, "English");

  const handleCopyChat = (text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedChat(true);
    window.setTimeout(() => setCopiedChat(false), 1800);
  };

  return (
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
            Codebook v6 gives you the fast macro rankings (-95.6% tokens). Run an unconstrained
            full-text chat on key gap keywords to audit <strong>why</strong> competitors win, brand
            framing, and factual claims (saved into JSON export).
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
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-60"
            style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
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
              onCloseDrawer();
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
            Add {CHANNEL_UI[row.channel].provider === "openai" ? "OpenAI" : "Gemini"} Key in RAM to
            Run Live Full-Chat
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
  );
}
