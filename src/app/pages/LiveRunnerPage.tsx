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
    <div className="space-y-6">
      <div className="pb-4 border-b" style={{ borderColor: "var(--border-subtle)" }}>
        <div
          className="text-[11px] font-bold uppercase tracking-widest mb-1"
          style={{ color: "var(--accent)" }}
        >
          Zero-Storage Browser Execution
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight m-0">
          Live BYOK Batch Runner
        </h1>
        <p className="text-sm mt-1 m-0" style={{ color: "var(--text-muted)" }}>
          Run 1 to 2,500 keywords directly on your own OpenAI and Google Gemini API keys. Keys stay
          strictly in browser RAM and are never persisted on any server.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="space-y-6 lg:col-span-7">
          {/* Step 1: Ephemeral RAM Keys */}
          <SurfaceCard className="p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-bold m-0">1. API Keys (Browser RAM Only)</h2>
              <StatusBadge tone="success">0 Server Storage</StatusBadge>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                  <label htmlFor="openai-key-input" style={{ color: "var(--text-secondary)" }}>
                    OpenAI API Key
                  </label>
                  {(keyStatus.openai === "verified" || localFallbackKeys.openai) && (
                    <span className="text-[11px]" style={{ color: "var(--success)" }}>
                      Verified
                    </span>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <input
                    id="openai-key-input"
                    type="password"
                    value={openaiKey}
                    onChange={(e) => onChangeOpenaiKey(e.target.value)}
                    placeholder={localFallbackKeys.openai ? "Using local .dev.vars" : "sk-proj-..."}
                    className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-xs outline-none"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => onVerifyKey("openai")}
                    className="shrink-0 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {keyStatus.openai === "checking" ? "..." : "Verify"}
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                  <label htmlFor="gemini-key-input" style={{ color: "var(--text-secondary)" }}>
                    Google Gemini API Key
                  </label>
                  {(keyStatus.gemini === "verified" || localFallbackKeys.gemini) && (
                    <span className="text-[11px]" style={{ color: "var(--success)" }}>
                      Verified
                    </span>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <input
                    id="gemini-key-input"
                    type="password"
                    value={geminiKey}
                    onChange={(e) => onChangeGeminiKey(e.target.value)}
                    placeholder={localFallbackKeys.gemini ? "Using local .dev.vars" : "AIzaSy..."}
                    className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-xs outline-none"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => onVerifyKey("gemini")}
                    className="shrink-0 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {keyStatus.gemini === "checking" ? "..." : "Verify"}
                  </button>
                </div>
              </div>
            </div>
          </SurfaceCard>

          {/* Step 2: Brand Metadata & Labeled Form Fields */}
          <SurfaceCard className="p-6">
            <h2 className="text-base font-bold m-0 mb-4">
              2. Target Brand &amp; Keyword Portfolio
            </h2>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="runner-brand"
                  className="block text-xs font-semibold mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Brand Name
                </label>
                <input
                  id="runner-brand"
                  type="text"
                  value={runnerBrand}
                  onChange={(e) => onChangeRunnerBrand(e.target.value)}
                  placeholder="e.g. Stripe"
                  className="w-full rounded-lg border px-3 py-2 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="runner-domain"
                  className="block text-xs font-semibold mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Target Root Domain
                </label>
                <input
                  id="runner-domain"
                  type="text"
                  value={runnerDomain}
                  onChange={(e) => onChangeRunnerDomain(e.target.value)}
                  placeholder="e.g. stripe.com"
                  className="w-full rounded-lg border px-3 py-2 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="runner-aliases"
                  className="block text-xs font-semibold mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Owned Product / Sub-Brand Aliases{" "}
                  <span className="font-normal" style={{ color: "var(--text-muted)" }}>
                    (optional, comma-separated)
                  </span>
                </label>
                <input
                  id="runner-aliases"
                  type="text"
                  value={runnerAliases}
                  onChange={(e) => onChangeRunnerAliases(e.target.value)}
                  placeholder="e.g. Stripe Billing, Stripe Connect"
                  className="w-full rounded-lg border px-3 py-2 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="runner-country"
                  className="block text-xs font-semibold mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Target Country
                </label>
                <input
                  id="runner-country"
                  type="text"
                  value={runnerCountry}
                  onChange={(e) => onChangeRunnerCountry(e.target.value)}
                  placeholder="United States"
                  className="w-full rounded-lg border px-3 py-2 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="runner-language"
                  className="block text-xs font-semibold mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Response Language
                </label>
                <input
                  id="runner-language"
                  type="text"
                  value={runnerLanguage}
                  onChange={(e) => onChangeRunnerLanguage(e.target.value)}
                  placeholder="English"
                  className="w-full rounded-lg border px-3 py-2 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>
            </div>

            <div className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="runner-keywords"
                  className="text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Keywords{" "}
                  <span className="font-mono font-normal" style={{ color: "var(--accent)" }}>
                    ({parsedKeywordCount.toLocaleString("en-US")} unique)
                  </span>
                </label>

                <div className="flex flex-wrap items-center gap-1.5">
                  {BENCHMARK_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onLoadPreset(p.id, false)}
                      className="rounded-md border px-2 py-0.5 text-[11px] font-medium cursor-pointer"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-muted)",
                      }}
                    >
                      {p.brandName} (100)
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => onLoadPreset("fintech_stripe", true)}
                    className="rounded-md border px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-strong)",
                      color: "var(--text-primary)",
                    }}
                  >
                    1,000-Kw Test
                  </button>
                </div>
              </div>

              <textarea
                id="runner-keywords"
                value={runnerKeywordsText}
                onChange={(e) => onChangeRunnerKeywordsText(e.target.value)}
                rows={9}
                wrap="off"
                placeholder={
                  "online payment gateway for startups | Payment Gateways\nusage based metered billing api | SaaS Billing"
                }
                className="w-full rounded-xl border p-3.5 font-mono text-xs outline-none overflow-x-auto"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              />
            </div>
          </SurfaceCard>
        </div>

        <div className="lg:col-span-5">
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
    </div>
  );
}
