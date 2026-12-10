import { useState } from "react";
import { Copy, Terminal } from "lucide-react";
import { UNIVERSAL_GROUNDED_CODEBOOK_PROMPT } from "../../core/index.ts";
import { SurfaceCard } from "../components/Primitives.tsx";

export function ArchitecturePage() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copySnippet = (id: string, value: string) => {
    void navigator.clipboard.writeText(value);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b" style={{ borderColor: "var(--border-subtle)" }}>
        <div
          className="text-[11px] font-bold uppercase tracking-widest mb-1"
          style={{ color: "var(--accent)" }}
        >
          Open-Source Architecture &amp; CLI
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight m-0">
          Three Primitives Behind 95.6% Token Compression
        </h1>
        <p className="text-sm m-0 mt-1" style={{ color: "var(--text-muted)" }}>
          Auditable TypeScript core shared identically across the Web Runner, Cloudflare Worker, and
          Node.js CLI.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3 items-stretch">
        <SurfaceCard className="p-5 flex flex-col justify-between">
          <div>
            <div className="font-mono text-[11px] font-bold uppercase" style={{ color: "var(--accent)" }}>
              01 · Output Compression
            </div>
            <h2 className="text-base font-bold mt-2 mb-1.5">
              4-in-1 Integer ID-Codebook
            </h2>
            <p className="text-xs leading-relaxed m-0" style={{ color: "var(--text-muted)" }}>
              Performs one grounded search per keyword, declares canonical entities once in{" "}
              <code>D:1=Name@domain#ROLE</code>, and ranks 4 buyer angles (<code>A1..A4</code>) by
              integer ID in ~58 output tokens per buyer prompt.
            </p>
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-5 flex flex-col justify-between">
          <div>
            <div className="font-mono text-[11px] font-bold uppercase" style={{ color: "var(--accent)" }}>
              02 · Input Prefix Caching
            </div>
            <h2 className="text-base font-bold mt-2 mb-1.5">
              &gt;1,024-Token Static System Prefix
            </h2>
            <p className="text-xs leading-relaxed m-0" style={{ color: "var(--text-muted)" }}>
              All rules and neutral format examples sit inside an immutable &gt;1,400-token system
              prefix with a deterministic cache key, triggering 90-95% cached input discounts across
              OpenAI and Google Gemini.
            </p>
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-5 flex flex-col justify-between">
          <div>
            <div className="font-mono text-[11px] font-bold uppercase" style={{ color: "var(--accent)" }}>
              03 · 0-Token Citations
            </div>
            <h2 className="text-base font-bold mt-2 mb-1.5">
              Native Grounding Metadata
            </h2>
            <p className="text-xs leading-relaxed m-0" style={{ color: "var(--text-muted)" }}>
              Forbids URL strings in generated text and extracts verified URLs and fan-out search
              queries straight from OpenAI <code>web_search_call</code> and Gemini{" "}
              <code>groundingChunks</code> at zero output-token cost.
            </p>
          </div>
        </SurfaceCard>
      </div>

      <SurfaceCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal size={16} style={{ color: "var(--accent)" }} />
            <h3 className="text-sm font-bold m-0">
              Headless CLI, Hybrid Full-Chat Mode &amp; Self-Hosting
            </h3>
          </div>
          <button
            type="button"
            onClick={() =>
              copySnippet(
                "cli",
                'git clone https://github.com/riisager/fullmention-token-saver.git\ncd fullmention-token-saver && npm install\nnpm run scan -- --brand "Stripe" --domain "stripe.com" --keywords keywords.txt --mode hybrid --deep-dive-gaps 15 --out stripe-hybrid.json'
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <Copy size={12} />
            {copiedId === "cli" ? "Copied" : "Copy Commands"}
          </button>
        </div>
        <pre
          className="mt-3 overflow-x-auto rounded-xl border p-4 font-mono text-xs leading-relaxed"
          style={{
            backgroundColor: "var(--bg-elevated)",
            borderColor: "var(--border-subtle)",
            color: "var(--text-secondary)",
          }}
        >
          {`git clone https://github.com/riisager/fullmention-token-saver.git
cd fullmention-token-saver && npm install

# 1. Headless CLI: Codebook v6 Radar + Full-Chat Deep Dives on Top 15 Gap Keywords
OPENAI_API_KEY=sk-... GEMINI_API_KEY=AIza... npm run scan -- \\
  --brand "Stripe" --domain "stripe.com" --keywords keywords.txt \\
  --mode hybrid --deep-dive-gaps 15 --out stripe-hybrid.json

# 2. Local Sandbox or 1-Command Free Cloudflare Worker Deploy
npm run dev
npm run deploy`}
        </pre>
      </SurfaceCard>

      <SurfaceCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold m-0">
              Universal Grounded Codebook v6 System Prompt
            </h3>
            <p className="text-xs m-0 mt-0.5" style={{ color: "var(--text-muted)" }}>
              Source: <code>src/core/prompt.ts</code> (zero category or brand priming bias)
            </p>
          </div>
          <button
            type="button"
            onClick={() => copySnippet("prompt", UNIVERSAL_GROUNDED_CODEBOOK_PROMPT)}
            className="inline-flex items-center gap-1 rounded-lg border px-3 py-1 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <Copy size={12} />
            {copiedId === "prompt" ? "Copied" : "Copy Prompt"}
          </button>
        </div>
        <pre
          className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap rounded-xl border p-4 font-mono text-[11px] leading-relaxed"
          style={{
            backgroundColor: "var(--bg-elevated)",
            borderColor: "var(--border-subtle)",
            color: "var(--text-muted)",
          }}
        >
          {UNIVERSAL_GROUNDED_CODEBOOK_PROMPT}
        </pre>
      </SurfaceCard>
    </div>
  );
}
