import { useState } from "react";
import { Copy, Terminal } from "lucide-react";
import { UNIVERSAL_GROUNDED_CODEBOOK_PROMPT } from "../../core/index.ts";
import { StatusBadge, SurfaceCard } from "../components/Primitives.tsx";

export function ArchitecturePage() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copySnippet = (id: string, value: string) => {
    void navigator.clipboard.writeText(value);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold m-0">
          How FullMention Cuts Grounded AI Tracking Tokens by ~95%
        </h2>
        <p className="text-sm m-0 mt-1" style={{ color: "var(--text-muted)" }}>
          Three composable engineering primitives anyone can verify and run in ~300 lines of
          TypeScript.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SurfaceCard>
          <StatusBadge tone="accent">Pillar 1 · Output Compression</StatusBadge>
          <h3 className="text-base font-bold mt-3 mb-1.5">
            4-in-1 Integer ID-Codebook (~230 Output Tokens)
          </h3>
          <p className="text-xs leading-relaxed m-0" style={{ color: "var(--text-secondary)" }}>
            Instead of firing 4 separate conversational prompts (~5,240 verbose output tokens + 16
            paid search tool calls), the model performs <strong>one</strong> live web search,
            defines entities once in <code>D:1=Name@domain#ROLE</code>, and ranks 4 buyer personas (
            <code>A1..A4</code>) using integer pointers (<code>1&gt;3&gt;2&gt;5</code>) — just{" "}
            <strong>~58 text tokens per buyer prompt</strong>.
          </p>
        </SurfaceCard>

        <SurfaceCard>
          <StatusBadge tone="success">Pillar 2 · Input Prefix Caching</StatusBadge>
          <h3 className="text-base font-bold mt-3 mb-1.5">
            &gt;1,024-Token Locked Static System Prefix
          </h3>
          <p className="text-xs leading-relaxed m-0" style={{ color: "var(--text-secondary)" }}>
            All rules and neutral format examples sit in an immutable &gt;1,400-token developer
            prefix with a deterministic <code>prompt_cache_key</code>, triggering 90–95% cached
            input discounts on OpenAI <code>gpt-6.2-sol</code> and Google <code>Gemini 4</code>.
          </p>
        </SurfaceCard>

        <SurfaceCard>
          <StatusBadge tone="warning">Pillar 3 · 0-Token Citations</StatusBadge>
          <h3 className="text-base font-bold mt-3 mb-1.5">
            Native Grounding Metadata Extraction
          </h3>
          <p className="text-xs leading-relaxed m-0" style={{ color: "var(--text-secondary)" }}>
            Asking an LLM to write out cited URLs wastes hundreds of expensive output tokens and
            invites hallucinated links. FullMention forbids URLs in text output and harvests real
            visited URLs &amp; fan-out queries straight from <code>web_search_call</code> and{" "}
            <code>groundingMetadata</code> for <strong>0 output tokens</strong>.
          </p>
        </SurfaceCard>
      </div>

      <SurfaceCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal size={17} style={{ color: "var(--accent)" }} />
            <h3 className="text-base font-bold m-0">
              Run via CLI, GitHub Actions Cron, or Self-Host on Cloudflare Free Tier
            </h3>
          </div>
          <button
            type="button"
            onClick={() =>
              copySnippet(
                "cli",
                "git clone https://github.com/riisager/fullmention-token-saver.git\ncd fullmention-token-saver && npm install\nnpm run scan -- --brand \"Stripe\" --domain \"stripe.com\" --keywords keywords.txt --out stripe-sov.json"
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <Copy size={12} />
            {copiedId === "cli" ? "Copied!" : "Copy CLI Commands"}
          </button>
        </div>
        <pre
          className="mt-3 overflow-x-auto rounded-xl border p-4 font-mono text-xs leading-relaxed"
          style={{
            backgroundColor: "var(--bg-elevated)",
            borderColor: "var(--border-subtle)",
            color: "var(--success)",
          }}
        >
          {`git clone https://github.com/riisager/fullmention-token-saver.git
cd fullmention-token-saver && npm install

# 1. Headless CLI: Fast Codebook v6 Radar OR Hybrid Radar + Full-Chat Gap Deep Dives (Node 22.18+)
OPENAI_API_KEY=sk-... GEMINI_API_KEY=AIza... npm run scan -- \\
  --brand "Stripe" --domain "stripe.com" --keywords keywords.txt \\
  --mode hybrid --deep-dive-gaps 15 --out stripe-hybrid.json

# 2. Local Web UI + Worker Sandbox, or 1-Command Free Cloudflare Deploy
npm run dev
npm run deploy`}
        </pre>
      </SurfaceCard>

      <SurfaceCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold m-0">
              Full Universal Grounded Codebook v6 System Prompt (&gt;1,400 Tokens)
            </h3>
            <p className="text-xs m-0 mt-0.5" style={{ color: "var(--text-muted)" }}>
              Auditable source from <code>src/core/prompt.ts</code> — zero brand priming bias.
            </p>
          </div>
          <button
            type="button"
            onClick={() => copySnippet("prompt", UNIVERSAL_GROUNDED_CODEBOOK_PROMPT)}
            className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <Copy size={12} />
            {copiedId === "prompt" ? "Copied!" : "Copy Full Prompt"}
          </button>
        </div>
        <pre
          className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap rounded-xl border p-4 font-mono text-[11px] leading-relaxed"
          style={{
            backgroundColor: "var(--bg-elevated)",
            borderColor: "var(--border-subtle)",
            color: "var(--text-secondary)",
          }}
        >
          {UNIVERSAL_GROUNDED_CODEBOOK_PROMPT}
        </pre>
      </SurfaceCard>
    </div>
  );
}
