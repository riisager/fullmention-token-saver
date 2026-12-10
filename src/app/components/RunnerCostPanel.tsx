import { Pause, Play, RotateCcw } from "lucide-react";
import { ALL_CHANNEL_IDS, type ChannelId, type CostEstimateBreakdown } from "../../core/index.ts";
import { CHANNEL_UI } from "../constants.ts";
import type { CustomRunCheckpoint } from "../lib/idbStore.ts";
import { SegmentedGroup, StatusBadge, SurfaceCard } from "./Primitives.tsx";

export function RunnerCostPanel({
  runnerChannels,
  onToggleRunnerChannel,
  runnerConcurrency,
  onChangeRunnerConcurrency,
  parsedKeywordCount,
  liveCostEstimate,
  isRunningLive,
  customCheckpoint,
  onStartOrResumeRun,
  onPauseRun,
  onResetCheckpoint,
}: {
  runnerChannels: ChannelId[];
  onToggleRunnerChannel: (ch: ChannelId) => void;
  runnerConcurrency: number;
  onChangeRunnerConcurrency: (n: number) => void;
  parsedKeywordCount: number;
  liveCostEstimate: CostEstimateBreakdown;
  isRunningLive: boolean;
  customCheckpoint: CustomRunCheckpoint | null;
  onStartOrResumeRun: (resumeExisting: boolean) => void;
  onPauseRun: () => void;
  onResetCheckpoint: () => void;
}) {
  return (
    <SurfaceCard highlight className="p-6">
      <h2 className="text-base font-bold m-0">3. Parallel Worker-Pool &amp; Token Spend Preview</h2>
      <p className="mt-1 text-xs m-0" style={{ color: "var(--text-muted)" }}>
        Your browser orchestrates parallel single-keyword requests and checkpoints every completed
        probe to <code>IndexedDB</code>.
      </p>

      <div className="mt-4 space-y-2">
        {ALL_CHANNEL_IDS.map((chId) => {
          const meta = CHANNEL_UI[chId];
          const checked = runnerChannels.includes(chId);
          return (
            <div
              key={chId}
              onClick={() => onToggleRunnerChannel(chId)}
              className="flex cursor-pointer items-center justify-between rounded-xl border p-3 transition-all"
              style={{
                backgroundColor: checked ? "var(--accent-soft)" : "var(--bg-elevated)",
                borderColor: checked ? "var(--accent)" : "var(--border-subtle)",
                opacity: checked ? 1 : 0.7,
              }}
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-bold">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {}}
                    className="accent-cyan-500"
                  />
                  {meta.label}
                </div>
                <div
                  className="mt-0.5 pl-5 font-mono text-[11px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  {meta.model} + Live Web Grounding
                </div>
              </div>
              <StatusBadge tone={meta.provider === "gemini" ? "success" : "neutral"}>
                {meta.provider === "gemini" ? "5,000/mo Free Search" : "$0.01/search"}
              </StatusBadge>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="text-xs font-bold" style={{ color: "var(--text-secondary)" }}>
          Parallel Browser Workers
        </span>
        <SegmentedGroup
          value={String(runnerConcurrency)}
          onChange={(v) => onChangeRunnerConcurrency(Number(v))}
          options={[
            { value: "3", label: "3x" },
            { value: "6", label: "6x" },
            { value: "10", label: "10x" },
          ]}
        />
      </div>

      <div
        className="mt-4 rounded-xl border p-4 text-xs"
        style={{
          backgroundColor: "var(--bg-elevated)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div
          className="flex items-center justify-between border-b pb-2.5"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <span style={{ color: "var(--text-muted)" }}>Simulated Buyer Prompts</span>
          <span className="font-mono text-sm font-extrabold">
            {liveCostEstimate.totalSimulatedBuyerPrompts.toLocaleString("en-US")}
          </span>
        </div>

        <div className="mt-2.5 space-y-1.5" style={{ color: "var(--text-secondary)" }}>
          <div className="flex justify-between">
            <span>Grounded API Calls (4 prompts/call)</span>
            <span className="font-mono font-bold">
              {liveCostEstimate.totalApiCalls.toLocaleString("en-US")}
            </span>
          </div>
          <div className="flex justify-between">
            <span>OpenAI ({liveCostEstimate.openaiCalls.toLocaleString("en-US")} calls)</span>
            <span className="font-mono">
              $
              {(liveCostEstimate.openaiTokenCostUsd + liveCostEstimate.openaiSearchCostUsd).toFixed(
                2
              )}
            </span>
          </div>
          <div className="flex justify-between">
            <span>
              Gemini 4 ({liveCostEstimate.geminiFreeSearchesCovered.toLocaleString("en-US")} free
              groundings!)
            </span>
            <span className="font-mono">
              $
              {(liveCostEstimate.geminiTokenCostUsd + liveCostEstimate.geminiSearchCostUsd).toFixed(
                2
              )}
            </span>
          </div>
          <div
            className="flex justify-between pt-2 text-sm font-extrabold"
            style={{ color: "var(--accent)" }}
          >
            <span>Estimated Total BYOK Spend</span>
            <span className="font-mono">${liveCostEstimate.totalEstimatedUsd.toFixed(2)}</span>
          </div>
        </div>

        <div
          className="mt-3 rounded-lg px-3 py-2 text-[11px]"
          style={{ backgroundColor: "var(--success-soft)", color: "var(--success)" }}
        >
          Saves <strong>{liveCostEstimate.costSavingsPercent}%</strong> vs. traditional verbose
          tracking (${liveCostEstimate.naiveFullVerboseEquivalentUsd.toLocaleString("en-US")}) &amp;
          cuts output tokens by <strong>{liveCostEstimate.tokenSavingsPercent}%</strong>.
        </div>
      </div>

      <div className="mt-5 space-y-2.5">
        {isRunningLive ? (
          <button
            type="button"
            onClick={onPauseRun}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-sm font-extrabold text-white"
            style={{ backgroundColor: "var(--warning)" }}
          >
            <Pause size={16} />
            Pause Worker-Pool (Saved in IndexedDB)
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onStartOrResumeRun(false)}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-sm font-extrabold text-white shadow-sm"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Play size={16} />
            Start Live BYOK Run ({parsedKeywordCount.toLocaleString("en-US")} Kws)
          </button>
        )}

        {customCheckpoint && !isRunningLive && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onStartOrResumeRun(true)}
              className="flex-1 flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            >
              <Play size={13} style={{ color: "var(--success)" }} />
              Resume Checkpoint ({customCheckpoint.rows.length})
            </button>
            <button
              type="button"
              onClick={onResetCheckpoint}
              className="flex cursor-pointer items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
                color: "var(--danger)",
              }}
            >
              <RotateCcw size={13} /> Reset
            </button>
          </div>
        )}
      </div>
    </SurfaceCard>
  );
}
