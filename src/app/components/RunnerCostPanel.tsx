import { Pause, Play, RotateCcw } from "lucide-react";
import { ALL_CHANNEL_IDS, type ChannelId, type CostEstimateBreakdown } from "../../core/index.ts";
import { CHANNEL_UI } from "../constants.ts";
import type { CustomRunCheckpoint } from "../lib/idbStore.ts";
import { SegmentedGroup, SurfaceCard } from "./Primitives.tsx";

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
    <SurfaceCard className="p-6">
      <h2 className="text-base font-bold m-0">3. Surfaces &amp; Cost Preview</h2>
      <p className="mt-1 text-xs m-0" style={{ color: "var(--text-muted)" }}>
        Parallel browser workers checkpoint every completed probe to local <code>IndexedDB</code>.
      </p>

      <div className="mt-4 divide-y rounded-xl border overflow-hidden" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}>
        {ALL_CHANNEL_IDS.map((chId) => {
          const meta = CHANNEL_UI[chId];
          const checked = runnerChannels.includes(chId);
          return (
            <label
              key={chId}
              className="flex cursor-pointer items-center justify-between gap-3 px-3.5 py-3 transition-colors"
              style={{
                borderColor: "var(--border-subtle)",
                opacity: checked ? 1 : 0.6,
              }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleRunnerChannel(chId)}
                  className="accent-cyan-500 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate" style={{ color: "var(--text-primary)" }}>
                    {meta.label}
                  </div>
                  <div className="font-mono text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                    {meta.model}
                  </div>
                </div>
              </div>
              <span
                className="font-mono text-[11px] shrink-0"
                style={{ color: meta.provider === "gemini" ? "var(--success)" : "var(--text-muted)" }}
              >
                {meta.provider === "gemini" ? "5k/mo free" : "$0.01/search"}
              </span>
            </label>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold" style={{ color: "var(--text-secondary)" }}>
          Concurrency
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
        className="mt-4 rounded-xl border p-4 text-xs space-y-2"
        style={{
          backgroundColor: "var(--bg-elevated)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="flex justify-between" style={{ color: "var(--text-secondary)" }}>
          <span>Evaluated buyer prompts</span>
          <span className="font-mono font-semibold">
            {liveCostEstimate.totalSimulatedBuyerPrompts.toLocaleString("en-US")}
          </span>
        </div>
        <div className="flex justify-between" style={{ color: "var(--text-secondary)" }}>
          <span>Grounded API calls (4-in-1)</span>
          <span className="font-mono font-semibold">
            {liveCostEstimate.totalApiCalls.toLocaleString("en-US")}
          </span>
        </div>
        <div className="flex justify-between" style={{ color: "var(--text-muted)" }}>
          <span>OpenAI ({liveCostEstimate.openaiCalls.toLocaleString("en-US")} calls)</span>
          <span className="font-mono">
            ${(liveCostEstimate.openaiTokenCostUsd + liveCostEstimate.openaiSearchCostUsd).toFixed(2)}
          </span>
        </div>
        <div className="flex justify-between" style={{ color: "var(--text-muted)" }}>
          <span>
            Gemini ({liveCostEstimate.geminiFreeSearchesCovered.toLocaleString("en-US")} free searches)
          </span>
          <span className="font-mono">
            ${(liveCostEstimate.geminiTokenCostUsd + liveCostEstimate.geminiSearchCostUsd).toFixed(2)}
          </span>
        </div>

        <div
          className="flex justify-between pt-2.5 border-t text-sm font-bold"
          style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
        >
          <span>Estimated BYOK Spend</span>
          <span className="font-mono" style={{ color: "var(--accent)" }}>
            ${liveCostEstimate.totalEstimatedUsd.toFixed(2)}
          </span>
        </div>

        <div className="text-[11px] pt-0.5" style={{ color: "var(--success)" }}>
          Saves {liveCostEstimate.costSavingsPercent}% vs. ~$
          {liveCostEstimate.naiveFullVerboseEquivalentUsd.toLocaleString("en-US")} full-text
          baseline (-{liveCostEstimate.tokenSavingsPercent}% output tokens).
        </div>
      </div>

      <div className="mt-5 space-y-2.5">
        {isRunningLive ? (
          <button
            type="button"
            onClick={onPauseRun}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-white"
            style={{ backgroundColor: "var(--warning)" }}
          >
            <Pause size={14} />
            Pause Scan (Saved in IndexedDB)
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onStartOrResumeRun(false)}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-xs font-extrabold transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
          >
            <Play size={14} />
            Start Live BYOK Scan ({parsedKeywordCount.toLocaleString("en-US")} Keywords)
          </button>
        )}

        {customCheckpoint && !isRunningLive && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onStartOrResumeRun(true)}
              className="flex-1 flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            >
              <Play size={12} style={{ color: "var(--success)" }} />
              Resume ({customCheckpoint.rows.length})
            </button>
            <button
              type="button"
              onClick={onResetCheckpoint}
              className="flex cursor-pointer items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
                color: "var(--danger)",
              }}
            >
              <RotateCcw size={12} /> Reset
            </button>
          </div>
        )}
      </div>
    </SurfaceCard>
  );
}
