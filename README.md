# FullMention Token-Saver (MIT Open-Source)

> **Cut grounded AI Share-of-Voice tracking tokens by 95.6%.** Open-source TypeScript engine, Zero-Storage BYOK Web Runner, and headless Node.js CLI for measuring real brand rankings and citations across **ChatGPT (`gpt-6.2-sol`)**, **Google Gemini App (`gemini-4-carbon`)**, and **Google AI Overviews (`gemini-4-hydrogen`)** - empirically validated against **360 unconstrained consumer AI chats**.

[![CI](https://github.com/riisager/fullmention-token-saver/actions/workflows/ci.yml/badge.svg)](https://github.com/riisager/fullmention-token-saver/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0284c7.svg)](./LICENSE)
[![Live Web Runner](https://img.shields.io/badge/Live_BYOK_Runner-app.fullmention.com-059669.svg)](https://app.fullmention.com)
[![Guides & 16 AI Skills](https://img.shields.io/badge/Guides_%26_16_AI_Skills-fullmention.com-2563eb.svg)](https://www.fullmention.com)
[![Runtime: Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-Stateless_Zero--DB-d97706.svg)](./wrangler.jsonc)

**Zero login. Zero database bindings. Zero SaaS upsells. Zero server-side API key storage.**

![FullMention Visual Guide - 4 Verbose Chats vs. 6-Line Codebook v6](./docs/screenshots/visual-guide-hero.png)

---

## How It Works in 15 Seconds

LLM providers bill per generated output token (4x to 8x more expensive than input tokens) plus per web search tool call.

When teams track AI visibility across **4 realistic buyer intents per keyword** (*Best overall, Best value/SMB, Enterprise/pro tier, and Best websites to buy/evaluate today*), naive scripts burn ~95% of their budget paying models to repeat identical brand names inside long markdown essays:

```text
NAIVE FULL-TEXT TRACKING (4 Separate Chats + Extractor = ~$708 / 1,000 Keywords)
┌─────────────────────────────────────────────────────────────────────────────┐
│ Chat 1 ("Best overall?")    -> 3 web searches -> 1,480 tokens of prose      │
│ Chat 2 ("Best value/SMB?")  -> 4 web searches -> 1,390 tokens of prose      │
│ Chat 3 ("Enterprise/pro?")  -> 4 web searches -> 1,520 tokens of prose      │
│ Chat 4 ("Where to buy?")    -> 3 web searches -> 1,450 tokens of prose      │
│ + Call 5 (JSON Extractor)   -> Re-reads all 4 essays just to parse entities │
├─────────────────────────────────────────────────────────────────────────────┤
│ FOOTPRINT PER KEYWORD: ~5,840 output tokens + 14 web searches               │
└─────────────────────────────────────────────────────────────────────────────┘

FULLMENTION CODEBOOK v6 (1 Grounded Search + Integer IDs = ~$36-$59 / 1,000 Kws)
┌─────────────────────────────────────────────────────────────────────────────┐
│ 1. Run ONE live web search and declare each canonical entity ONCE (Line D): │
│    INTENT:SOFTWARE_DIGITAL                                                  │
│    D:1=Stripe@stripe.com#B,2=Adyen@adyen.com#B,3=Square@squareup.com#B,     │
│      4=PayPal@paypal.com#B,5=Braintree@braintreepayments.com#B,             │
│      6=Helcim@helcim.com#B,7=G2@g2.com#M                                    │
│                                                                             │
│ 2. Rank all 4 buyer intents using integer pointers only (Lines A1..A4):     │
│    A1:1>4>3>5    (Mainstream best-overall)                                  │
│    A2:6>3>1>4    (Best value / startup / SMB)                               │
│    A3:2>1>5>4    (Enterprise / high-scale / specialist)                     │
│    A4:1>3>7>4    (Ready-to-act websites & trusted review portals)           │
│                                                                             │
│ 3. Harvest cited URLs & fan-out queries from API metadata (0 output tokens) │
├─────────────────────────────────────────────────────────────────────────────┤
│ FOOTPRINT PER KEYWORD: ~176-232 output tokens + 1 locked search (-95.6%)    │
└─────────────────────────────────────────────────────────────────────────────┘
```

```mermaid
flowchart LR
  KW["1 Keyword"] --> WS["1 Live Grounded Search"]
  WS --> D["Line D: Canonical Entity IDs (#B, #P, #M, #S)"]
  D --> A["Lines A1..A4: 4 Buyer Rank Vectors (1>4>3>5)"]
  WS --> META["Native API Grounding Metadata (0 Output Tokens)"]
  A --> SOV["Rank-Decay Calibrated Share of Voice %"]
  META --> CIT["Cited Domains & Competitor Gap URLs"]
```

### Role-Aware Share-of-Voice Math

Ranking 1st carries far more commercial weight than ranking 5th. Each rank position receives empirically calibrated decay points (`#1 = 1.00`, `#2 = 0.66`, `#3 = 0.45`, `#4 = 0.31`, `#5 = 0.21`, `#6 = 0.14`, `#7 = 0.10`, `#8 = 0.07`), and every entity carries a single-letter role tag so review directories never distort commercial brand Share of Voice:

- **`#B` (Brand):** Product maker, software vendor, or fintech/API platform *(competes in Commercial SoV)*
- **`#P` (Provider):** Multi-brand retailer, e-commerce store, agency, or service provider *(competes in Commercial SoV)*
- **`#M` (Marketplace / Portal):** Review aggregator or directory such as G2, Capterra, Amazon, or Reddit *(tracked separately as Portal Share)*
- **`#S` (Source / Authority):** Editorial publication, analyst firm, or standards body such as Gartner, Allure, or PCI SSC *(tracked separately as Authority SoV)*

---

## Empirical Validation: 360 Real Consumer Chats vs. 90 `Codebook v6` Probes

To verify that 6-line integer compression does not distort real-world rankings, we ran **360 unconstrained, full-text consumer chats** across `gpt-6.2-sol`, `gemini-4-carbon`, and `gemini-4-hydrogen` (30 stratified English keywords x 4 natural buyer prompts x 3 live grounded models) and compared the extracted winners head-to-head against **90 single-call `Codebook v6` probes**.

All 360 raw chat transcripts and 90 paired Codebook outputs are committed in [`public/ground-truth-30.json`](./public/ground-truth-30.json). Read the full methodology and limitations at **[www.fullmention.com/research/](https://www.fullmention.com/research/)**.

![Empirical Ground-Truth Study - 360 Real Chats vs. 90 Codebook v6 Probes](./docs/screenshots/ground-truth-360-chats.png)

### 1. Market-Share Fidelity Across 3 Verticals (120 Real Chats vs. 30 Probes Each)

| Vertical & Target Entity | 120 Real Chats SoV | `Codebook v5` (Initial) | **`Codebook v6` (Tuned)** | Target Bias (`v6` vs. Chats) | **Macro Market Cosine** |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Fintech - `Stripe` (`stripe.com`)** | **31.4%** | 27.0% *(-4.4 pp)* | **31.6%** | **+0.2 pp** | **98.74%** |
| **B2B SaaS - `HubSpot` (`hubspot.com`)** | **25.3%** | 23.3% *(-2.0 pp)* | **23.4%** | **-1.9 pp** | **99.06%** |
| **Retail - `Sephora` (`sephora.com`)** | **8.4%** | 11.6% *(+3.2 pp)* | **9.2%** | **+0.8 pp** | **94.01%** |

### 2. Measured Token, Search & Cost Savings (Actual Provider `usage` Counters)

| Metric (30 Keywords x 3 Models = 360 Buyer Prompts) | 360 Unconstrained Chats + Extractors | 90 `Codebook v6` Probes | Measured Reduction |
| :--- | :---: | :---: | :---: |
| **LLM API Calls** | `720` (`360` chats + `360` extractors) | **`90`** single-pass calls | **-87.5% API calls** |
| **Live Web Search Executions** | `1,457` uncapped searches | **`60`** locked searches | **-95.9% web searches** |
| **Pure Text Output Tokens** | `471,845` tok (`1,311` / prompt) | **`20,843`** tok (**`58` / prompt**) | **-95.6% output tokens** |
| **Total Generated Tokens (Text + Thought)** | `707,161` tok | **`32,458`** tok | **-95.4% generated tokens** |
| **Cached Input Prefix Tokens** | `0` | **`188,938`** (`>1,024`-tok prefix cache) | **90-95% input cache hit** |
| **Measured Realtime API Spend (30 Kws)** | **`$21.24`** (`~$708` / 1,000 kws) | **`$1.77`** (`$58.90` / 1k live, `~$36` batch) | **-91.7% realtime cost** |

### 3. Full 300-Keyword Live Production Dataset (`900` Calls / `3,600` Buyer Prompts)

Every pre-loaded benchmark in [`public/benchmarks-900-live.json`](./public/benchmarks-900-live.json) comes from **100% real live OpenAI and Google Gemini API calls** (zero synthetic or PRNG data):

![Live 100-Keyword Stripe Benchmark - 300 Grounded API Calls](./docs/screenshots/live-benchmark-stripe.png)

| 100-Keyword Industry Benchmark (`300` Calls / `1,200` Prompts Each) | Target Commercial SoV | Pure Text Output Tokens | Avg Output / Prompt | Actual 3-Model Spend |
| :--- | :---: | :---: | :---: | :---: |
| **Fintech & Payments - `Stripe` (`100` keywords)** | **24.8%** | `65,604` tok | `55` tok / prompt | **`$5.92`** |
| **B2B SaaS & CRM - `HubSpot` (`100` keywords)** | **12.9%** | `68,076` tok | `57` tok / prompt | **`$5.77`** |
| **Retail & E-Commerce - `Sephora` (`100` keywords)** | **9.5%** | `77,793` tok | `65` tok / prompt | **`$6.18`** |
| **TOTAL (`300` Keywords / `900` Calls / `3,600` Prompts)** | - | **`211,473` tok** | **`59` tok / prompt** | **`$17.87`** *(vs. ~$212 naive)* |

> **Free Google Search Grounding Quota:** Standard Google Gemini API keys include **5,000 free grounded Google Search calls per month** across Flash and Flash-Lite models. Because each `Codebook v6` call covers 4 buyer prompts, **1,000 keywords across both Gemini channels (`2,000` calls = `8,000` buyer prompts) incur `$0.00` in search tool fees**.

---

## The 98/2 Hybrid Workflow: Macro Radar + Stage-2 Full-Chat Deep Dives

Paying for 1,300 words of prose across 1,000 keywords every week wastes ~95% of your budget when most keywords only require rank, Share-of-Voice, and citation monitoring. Conversely, relying *only* on integer rank codes leaves out qualitative prose on the **15 to 20 high-priority gap keywords** where competitors beat you and you need to know *why*.

FullMention supports a built-in **2-Stage Hybrid Funnel** in both the Web App and CLI:

1. **Stage 1 - Macro Radar (`Codebook v6` across 100% of keywords):** Scan 100 to 1,000+ keywords (`~$58.90` live / `~$36` batch for 1,000 kws) to map Share of Voice, competitor podiums, and 0-token citation gaps.
2. **Stage 2 - Micro Forensics (`Full-Chat Deep Dives` on Top 15-20 Gap Keywords):** Fire unconstrained, natural consumer prompts (`A1..A4`, zero formatting constraints) on your top low-SoV gaps (`~$3.50` for 20 keywords on `A1` across 3 models) to capture qualitative brand framing, competitor `#1` win arguments, and outdated facts/hallucinations.
   - **In the Web UI ([app.fullmention.com](https://app.fullmention.com)):** Click any keyword row to open the inspector drawer, pick an angle (`A1..A4`), and click **Run Live Full-Chat Deep Dive** (pre-captured transcripts are also viewable with 0 API keys on all 30 Ground-Truth keywords). Captured chats are stored in `rows[].fullChats` inside your exported JSON.
   - **In the CLI (`--mode hybrid`):** Automatically scans your full keyword list with `Codebook v6`, selects the top `N` lowest-SoV gap keywords, and runs unconstrained full-chat deep dives on them in a single pass.

---

## Zero-Storage BYOK Privacy Architecture

1. **Browser-RAM Keys Only:** In the Web Runner, your OpenAI (`sk-...`) and Gemini (`AIza...`) keys live **only in React memory** for the active tab. They are never written to `localStorage`, `IndexedDB`, cookies, or any server.
2. **Stateless Zero-Database Worker:** Each probe sends the key over HTTPS (`X-OpenAI-Key` / `X-Gemini-Key`) to a stateless Cloudflare Worker ([`src/worker/index.ts`](./src/worker/index.ts)) whose compile-time environment contract ([`src/worker/env.ts`](./src/worker/env.ts)) declares **zero D1, KV, R2, or Queue bindings**.
3. **Resumable Local Checkpoints:** Parallel browser workers (`3x` to `10x`) checkpoint completed `ProbeResultRow` records (never keys) to your browser's local `IndexedDB`, enabling instant **Pause, Resume, CSV Export, and JSON Export**.

---

## Quickstart: Web App, Headless CLI, or Self-Hosted Worker

### 1. Hosted Zero-Storage Web App (No Install)

Open **[https://app.fullmention.com](https://app.fullmention.com)** (Light Mode default with Dark Mode toggle) to inspect all 900 pre-loaded API probes and 360 real consumer chats, or paste your API key(s) in Browser RAM to run 1 to 2,500 custom keywords.

### 2. Local Development & Headless CLI (`Node.js >= 22.18.0`)

Node 22.18+ executes TypeScript natively - no extra build step is required to run the CLI:

```bash
git clone https://github.com/riisager/fullmention-token-saver.git
cd fullmention-token-saver
npm install

# Run strict TypeScript check + all 18 Vitest unit & empirical benchmark tests
npm run typecheck
npm test

# Preview API calls & token/cost savings with zero API spend (--dry-run)
npm run scan -- --preset fintech_stripe --dry-run

# Run a standard Codebook v6 batch scan (auto-resumes from --out JSON if interrupted)
OPENAI_API_KEY="sk-..." GEMINI_API_KEY="AIza..." npm run scan -- \
  --brand "Stripe" \
  --domain "stripe.com" \
  --keywords keywords.txt \
  --out stripe-sov.json \
  --csv stripe-sov.csv

# Run the 98/2 Hybrid Funnel: Codebook v6 radar + Full-Chat Deep Dives on top 15 gaps
OPENAI_API_KEY="sk-..." GEMINI_API_KEY="AIza..." npm run scan -- \
  --brand "Stripe" \
  --domain "stripe.com" \
  --keywords keywords.txt \
  --mode hybrid \
  --deep-dive-gaps 15 \
  --angles A1 \
  --out stripe-hybrid.json

# Start the local Vite + Cloudflare Worker development server
npm run dev
```

#### CLI Flag Reference (`npm run scan -- <flags>`)

| Flag | Description | Default |
| :--- | :--- | :--- |
| `--brand <name>` | Target brand name (e.g. `"Stripe"`) | From `--preset` |
| `--domain <domain>` | Target canonical root domain (e.g. `"stripe.com"`) | From `--preset` |
| `--aliases <a,b>` | Optional comma-separated sub-brand or product aliases | `""` |
| `--preset <id>` | Built-in 100-kw catalog: `fintech_stripe` \| `saas_hubspot` \| `ecommerce_sephora` | - |
| `--keywords <file\|csv>` | Newline-separated file (`keyword \| cluster`) or comma-separated list | From `--preset` |
| `--mode <mode>` | `codebook` (fast radar) \| `hybrid` (radar + gap full-chats) \| `full-chat` | `codebook` |
| `--deep-dive-gaps <N>` | Number of lowest-SoV gap keywords to deep-dive in `hybrid` mode | `10` |
| `--angles <A1,A2,...>` | Buyer angles (`A1..A4`) to run during Stage-2 Full-Chat Deep Dives | `A1` |
| `--channels <ids>` | Comma-separated: `chatgpt_app,gemini_app,ai_overviews` | Active API keys |
| `--country <name>` | Target geographic market | `"United States"` |
| `--language <name>` | Target response language | `"English"` |
| `--concurrency <1..12>` | Parallel grounded requests | `6` |
| `--out <path.json>` | Output JSON path (also used for incremental checkpoint resume) | `fullmention-results.json` |
| `--csv <path.csv>` | Optional flat CSV summary output path | - |
| `--dry-run` | Print exact call & token/cost estimate without calling external APIs | `false` |

### 3. Deploy Your Own Stateless Cloudflare Worker (Free Tier)

Because the Worker uses zero storage bindings, deploying to your own Cloudflare account takes one click or one command:

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/riisager/fullmention-token-saver)

```bash
npm run deploy
```

---

## Clean 5-Layer Repository Architecture

`src/core/` has zero runtime dependencies (no Cloudflare, Node, or React imports), and `src/providers/` uses only Web-Standard `fetch()` so both the Cloudflare Worker and Node CLI share one single source of truth with strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`, `0` `any` casts):

```text
src/
├── core/                      # Pure, zero-dependency Token-Saver domain & math layer
│   ├── types.ts               # Canonical domain types (Codebook, FullChatDeepDive, SoV, KPIs)
│   ├── prompt.ts              # >1,400-token Codebook v6 prompt + natural Stage-2 buyer prompts
│   ├── parser.ts              # 6-line ID-Codebook decoder & rank-decay SoV calculator
│   ├── channels.ts            # GPT-6.2 Sol + Gemini 4 Carbon/Hydrogen specs & cost math
│   ├── aggregator.ts          # Multi-probe KPI, leaderboard & 0-token citation aggregator
│   ├── serializers.ts         # Shared batch parser, gap selector & CSV/JSON snapshot encoders
│   └── index.ts               # Public barrel export for embedding in any TS runtime
├── providers/                 # Runtime-agnostic Web-Standard fetch() clients & decoders
│   ├── shared.ts              # Transient retry backoff & grounding citation deduplication
│   ├── openai.ts              # OpenAI /v1/responses Codebook + Full-Chat client & decoder
│   ├── gemini.ts              # Google Gemini :generateContent Codebook + Full-Chat client
│   └── index.ts               # Unified provider dispatcher shared by Worker and CLI
├── benchmarks/                # 100% real API datasets (zero synthetic PRNG code)
│   ├── catalog/               # Pure 100-keyword catalogs: sephora.ts, hubspot.ts, stripe.ts
│   ├── presets.ts             # Hydrates all 900 real live API calls through core/parser.ts
│   └── groundTruth.ts         # 30-keyword / 360-real-chat Ground-Truth validation metadata
├── cli/                       # Native Node 22.18+ CLI & GitHub Actions batch scanner
│   ├── args.ts                # Argument parser, .dev.vars loader & help reference
│   └── scan.ts                # Parallel worker-pool, checkpoint resume & --mode hybrid runner
├── worker/                    # 100% Stateless Zero-Storage BYOK Cloudflare Worker
│   ├── env.ts                 # Explicit zero-database Worker environment contract
│   └── index.ts               # Hono routes (/api/health, /api/estimate, /api/verify-key, /api/probe, /api/full-chat)
└── app/                       # Modular React 19 UI (Light Mode default + Dark Mode toggle)
    ├── pages/                 # VisualGuidePage, BenchmarkPage, GroundTruthPage, MatrixPage, LiveRunnerPage, ArchitecturePage
    ├── components/            # BrandLogo, Primitives, Sidebar, CodebookDrawer, FullChatDeepDivePanel, Leaderboards & Drawers
    ├── hooks/                 # useTheme & useByokRunner (worker-pool + IndexedDB checkpoints)
    ├── lib/                   # idbStore.ts, probeClient.ts & browser download exporters
    └── App.tsx                # Top-level application shell
.github/workflows/ci.yml       # Automated typecheck, 18 Vitest tests, CLI dry-run & build CI
tests/                         # 6 Vitest suites: parser, serializers, providers, worker, CLI & benchmarks
public/
├── benchmarks-900-live.json   # All 900 real live grounded Codebook v6 API responses (3 x 100 kws)
└── ground-truth-30.json       # 360 real live consumer chat excerpts + 90 Codebook v6 outputs
```

---

## Free Guides, Research Study & 16 Offline AI Analysis Skills (`fullmention.com`)

Visit **[www.fullmention.com](https://www.fullmention.com)** for free documentation and offline prompt skills built specifically for this MIT JSON format:

- **[2-Minute BYOK Setup Guide](https://www.fullmention.com/blog/2-minute-byok-setup-guide/):** Step-by-step instructions to claim Google's 5,000 free monthly Gemini Search groundings, run 100 to 1,000+ keywords in Browser RAM or via GitHub Actions cron, and combine `Codebook v6` with Full-Chat Deep Dives.
- **[360-Chat Empirical Research Study](https://www.fullmention.com/research/):** Full experimental design, `Codebook v5 -> v6` multi-category calibration, token anatomy, and engineering trade-offs.
- **[16 Free Claude / ChatGPT / Cursor Analysis Skills](https://www.fullmention.com/skills/):** Attach your exported `fullmention-<domain>-benchmark.json` snapshot to Claude, ChatGPT, or Cursor with our offline skills - including **[Gap Analysis](https://www.fullmention.com/skills/gap-analysis/)**, **[Full-Chat Context & Positioning Audit](https://www.fullmention.com/skills/full-chat-context-audit/)**, **[Competitor Citation Advantage](https://www.fullmention.com/skills/competitor-citation-advantage/)**, **[30-Day Action Plan](https://www.fullmention.com/skills/30-day-action-plan/)**, and the **[Local SQLite + BI Dashboard Starter](https://www.fullmention.com/skills/starter-prompt-card-grid-bi-dashboard/)**.

---

## Author & Related Free SEO / AI Micro-Tools

Created by **Søren Riisager** (20+ years in technical SEO, web architecture, and AI search visibility):

- **LinkedIn:** [linkedin.com/in/riisager](https://www.linkedin.com/in/riisager)
- **Riisager's Toolbox (`tulabot.com`):** [tulabot.com](https://tulabot.com) - fast, free, no-login technical SEO & AI utilities (Bulk HTTP Status & Redirect Checker for 100k+ URLs, AI Redirect Mapper, Webpage-to-Markdown, and unpersonalized SERP tools)
- **FullMention Guides & Research:** [www.fullmention.com](https://www.fullmention.com)

## License

MIT License - Copyright (c) 2026 [Søren Riisager](https://www.linkedin.com/in/riisager) ([fullmention.com](https://www.fullmention.com) · [tulabot.com](https://tulabot.com)). See [LICENSE](./LICENSE).
