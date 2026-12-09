import { Pause, Play, RotateCcw } from "lucide-react";
import { BENCHMARK_PRESETS, type BenchmarkPresetId } from "../../benchmarks/index.ts";
import { ALL_CHANNEL_IDS, type ChannelId, type CostEstimateBreakdown } from "../../core/index.ts";
import { SegmentedGroup, StatusBadge, SurfaceCard } from "../components/Primitives.tsx";
import { CHANNEL_UI } from "../constants.ts";
import type { CustomRunCheckpoint } from "../lib/idbStore.ts";

export function LiveRunnerPage({
  openaiKey,
  onChangeOpenaiKey,
  geminiKey,
  onChangeGeminiKey,
  localFallbackKeys,
  keyStatus,
  onVerifyKey,
  runnerBrand,
  onChangeRunnerBrand,
  runnerDomain,
  onChangeRunnerDomain,
  runnerAliases,
  onChangeRunnerAliases,
  runnerCountry,
  onChangeRunnerCountry,
  runnerLanguage,
  onChangeRunnerLanguage,
  runnerChannels,
  onToggleRunnerChannel,
  runnerConcurrency,
  onChangeRunnerConcurrency,
  runnerKeywordsText,
  onChangeRunnerKeywordsText,
  parsedKeywordCount,
  liveCostEstimate,
  isRunningLive,
  customCheckpoint,
  onLoadPreset,
  onStartOrResumeRun,
  onPauseRun,
  onResetCheckpoint,
}: {
  openaiKey: string;
  onChangeOpenaiKey: (v: string) => void;
  geminiKey: string;
  onChangeGeminiKey: (v: string) => void;
  localFallbackKeys: { openai: boolean; gemini: boolean };
  keyStatus: {
    openai?: "verified" | "checking" | "error";
    gemini?: "verified" | "checking" | "error";
  };
  onVerifyKey: (provider: "openai" | "gemini") => void;
  runnerBrand: string;
  onChangeRunnerBrand: (v: string) => void;
  runnerDomain: string;
  onChangeRunnerDomain: (v: string) => void;
  runnerAliases: string;
  onChangeRunnerAliases: (v: string) => void;
  runnerCountry: string;
  onChangeRunnerCountry: (v: string) => void;
  runnerLanguage: string;
  onChangeRunnerLanguage: (v: string) => void;
  runnerChannels: ChannelId[];
  onToggleRunnerChannel: (ch: ChannelId) => void;
  runnerConcurrency: number;
  onChangeRunnerConcurrency: (n: number) => void;
  runnerKeywordsText: string;
  onChangeRunnerKeywordsText: (v: string) => void;
  parsedKeywordCount: number;
  liveCostEstimate: CostEstimateBreakdown;
  isRunningLive: boolean;
  customCheckpoint: CustomRunCheckpoint | null;
  onLoadPreset: (presetId: BenchmarkPresetId, scale1000?: boolean) => void;
  onStartOrResumeRun: (resumeExisting: boolean) => void;
  onPauseRun: () => void;
  onResetCheckpoint: () => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        {/* Ephemeral RAM Keys Card */}
        <SurfaceCard className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold m-0">
                1. Ephemeral BYOK API Keys (Browser RAM Only)
              </h2>
              <p className="text-xs m-0 mt-1" style={{ color: "var(--text-muted)" }}>
                Keys are kept strictly in React memory for this tab, forwarded per single probe via{" "}
                <code>X-OpenAI-Key</code> / <code>X-Gemini-Key</code>, and never written to any
                database, cookie, or server log.
              </p>
            </div>
            <StatusBadge tone="success">Zero Server Storage</StatusBadge>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div
              className="rounded-xl border p-3.5"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                <span>OpenAI Key (GPT-6.2 Sol)</span>
                {keyStatus.openai === "verified" || localFallbackKeys.openai ? (
                  <span className="text-[11px]" style={{ color: "var(--success)" }}>
                    Ready
                  </span>
                ) : null}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="password"
                  value={openaiKey}
                  onChange={(e) => onChangeOpenaiKey(e.target.value)}
                  placeholder={localFallbackKeys.openai ? "Using local .dev.vars" : "sk-proj-..."}
                  className="min-w-0 flex-1 rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                />
                <button
                  type="button"
                  onClick={() => onVerifyKey("openai")}
                  className="shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  {keyStatus.openai === "checking" ? "..." : "Verify"}
                </button>
              </div>
            </div>

            <div
              className="rounded-xl border p-3.5"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                <span>Gemini Key (Carbon &amp; Hydrogen)</span>
                {keyStatus.gemini === "verified" || localFallbackKeys.gemini ? (
                  <span className="text-[11px]" style={{ color: "var(--success)" }}>
                    Ready
                  </span>
                ) : null}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="password"
                  value={geminiKey}
                  onChange={(e) => onChangeGeminiKey(e.target.value)}
                  placeholder={localFallbackKeys.gemini ? "Using local .dev.vars" : "AIzaSy..."}
                  className="min-w-0 flex-1 rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                />
                <button
                  type="button"
                  onClick={() => onVerifyKey("gemini")}
                  className="shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  {keyStatus.gemini === "checking" ? "..." : "Verify"}
                </button>
              </div>
            </div>
          </div>
        </SurfaceCard>

        {/* Target Brand & 1..2,500 Keyword Portfolio */}
        <SurfaceCard className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold m-0">
                2. Target Brand &amp; Keyword Batch (1 to 2,500 Keywords)
              </h2>
              <p className="text-xs m-0 mt-0.5" style={{ color: "var(--text-muted)" }}>
                Paste your own keywords (one per line, optional <code>keyword | cluster</code>) or
                load a 100-kw / 1,000-kw benchmark batch.
              </p>
            </div>
            <StatusBadge tone="accent">
              {parsedKeywordCount.toLocaleString("en-US")} unique keywords
            </StatusBadge>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={runnerBrand}
              onChange={(e) => onChangeRunnerBrand(e.target.value)}
              placeholder="Brand Name (e.g. Stripe)"
              className="rounded-xl border px-3 py-2 text-xs outline-none"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            />
            <input
              type="text"
              value={runnerDomain}
              onChange={(e) => onChangeRunnerDomain(e.target.value)}
              placeholder="Domain (e.g. stripe.com)"
              className="rounded-xl border px-3 py-2 text-xs outline-none"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            />
            <input
              type="text"
              value={runnerAliases}
              onChange={(e) => onChangeRunnerAliases(e.target.value)}
              placeholder="Sub-brands, comma-sep"
              className="rounded-xl border px-3 py-2 text-xs outline-none"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <input
              type="text"
              value={runnerCountry}
              onChange={(e) => onChangeRunnerCountry(e.target.value)}
              placeholder="Target Country (e.g. United States)"
              className="rounded-xl border px-3 py-2 text-xs outline-none"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            />
            <input
              type="text"
              value={runnerLanguage}
              onChange={(e) => onChangeRunnerLanguage(e.target.value)}
              placeholder="Language (e.g. English)"
              className="rounded-xl border px-3 py-2 text-xs outline-none"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            {BENCHMARK_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onLoadPreset(p.id, false)}
                className="rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                Load {p.brandName} (100)
              </button>
            ))}
            <button
              type="button"
              onClick={() => onLoadPreset("fintech_stripe", true)}
              className="rounded-lg border px-2.5 py-1 text-[11px] font-bold cursor-pointer"
              style={{
                backgroundColor: "var(--accent-soft)",
                borderColor: "var(--accent)",
                color: "var(--accent)",
              }}
            >
              Generate 1,000-Keyword Scale Test
            </button>
          </div>

          <textarea
            value={runnerKeywordsText}
            onChange={(e) => onChangeRunnerKeywordsText(e.target.value)}
            rows={10}
            placeholder={
              "online payment gateway for startups | Payment Gateways\nusage based metered billing api | SaaS Billing"
            }
            className="mt-3 w-full rounded-xl border p-3.5 font-mono text-xs outline-none"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          />
        </SurfaceCard>
      </div>

      {/* Right 5 cols: Surface Selection, Concurrency & Live Token Cost Calculator */}
      <div className="space-y-6 lg:col-span-5">
        <SurfaceCard highlight className="p-6">
          <h2 className="text-base font-bold m-0">
            3. Parallel Worker-Pool &amp; Token Spend Preview
          </h2>
          <p className="mt-1 text-xs m-0" style={{ color: "var(--text-muted)" }}>
            Your browser orchestrates parallel single-keyword requests and checkpoints every
            completed probe to <code>IndexedDB</code>.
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
                <span>
                  OpenAI ({liveCostEstimate.openaiCalls.toLocaleString("en-US")} calls)
                </span>
                <span className="font-mono">
                  $
                  {(
                    liveCostEstimate.openaiTokenCostUsd + liveCostEstimate.openaiSearchCostUsd
                  ).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>
                  Gemini 4 ({liveCostEstimate.geminiFreeSearchesCovered.toLocaleString("en-US")}{" "}
                  free groundings!)
                </span>
                <span className="font-mono">
                  $
                  {(
                    liveCostEstimate.geminiTokenCostUsd + liveCostEstimate.geminiSearchCostUsd
                  ).toFixed(2)}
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
              tracking (${liveCostEstimate.naiveFullVerboseEquivalentUsd.toLocaleString("en-US")})
              &amp; cuts output tokens by <strong>{liveCostEstimate.tokenSavingsPercent}%</strong>.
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
      </div>
    </div>
  );
}
