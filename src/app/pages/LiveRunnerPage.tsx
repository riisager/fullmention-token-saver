import { BENCHMARK_PRESETS, type BenchmarkPresetId } from "../../benchmarks/index.ts";
import type { ChannelId, CostEstimateBreakdown } from "../../core/index.ts";
import { StatusBadge, SurfaceCard } from "../components/Primitives.tsx";
import { RunnerCostPanel } from "../components/RunnerCostPanel.tsx";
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

      <div className="space-y-6 lg:col-span-5">
        <RunnerCostPanel
          runnerChannels={runnerChannels}
          onToggleRunnerChannel={onToggleRunnerChannel}
          runnerConcurrency={runnerConcurrency}
          onChangeRunnerConcurrency={onChangeRunnerConcurrency}
          parsedKeywordCount={parsedKeywordCount}
          liveCostEstimate={liveCostEstimate}
          isRunningLive={isRunningLive}
          customCheckpoint={customCheckpoint}
          onStartOrResumeRun={onStartOrResumeRun}
          onPauseRun={onPauseRun}
          onResetCheckpoint={onResetCheckpoint}
        />
      </div>
    </div>
  );
}
