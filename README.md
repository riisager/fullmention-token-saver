# Codebook v6: Compressing Grounded AI Visibility Tracking by 95.6% (Prove Me Wrong)

> **Hypothesis:** You do not need four 1,300-token grounded LLM essays per keyword to measure real brand Share of Voice across **ChatGPT (`gpt-6.2-sol`)**, **Google Gemini App (`gemini-4-carbon`)**, and **Google AI Overviews (`gemini-4-hydrogen`)**. Multiplexing 4 buyer intents onto **1 live web search** with a **6-line integer-mapped codebook (`Codebook v6`)** and harvesting citations from native grounding metadata at **0 output tokens** cuts pure text output tokens by **95.6%** and web searches by **95.9%** while preserving **94.0% to 99.1%** macro Share-of-Voice cosine similarity against **360 unconstrained consumer AI chats**.

[![CI](https://github.com/riisager/fullmention-token-saver/actions/workflows/ci.yml/badge.svg)](https://github.com/riisager/fullmention-token-saver/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0284c7.svg)](./LICENSE)
[![Protocol Spec](https://img.shields.io/badge/Protocol_Spec-fullmention.com-2563eb.svg)](https://www.fullmention.com/)
[![360-Chat Study](https://img.shields.io/badge/360--Chat_Study-fullmention.com%2Fresearch-0f766e.svg)](https://www.fullmention.com/research/)

**Prove me wrong:** Nothing here is for sale. Copy the exact [`Codebook v6` system prompt](./src/core/prompt.ts) into your own Python, Node, or notebook script, test it head-to-head against unconstrained chats on your hardest vertical (non-English, local SEO, YMYL, or dense e-commerce), and [open an issue](https://github.com/riisager/fullmention-token-saver/issues) with any counter-example where the compression distorts real-world rankings.

---

## The Prompt Engineering Spec (`Codebook v6`)

LLM APIs bill generated output tokens at **4x to 8x** the price of input tokens and charge per web-search tool execution. When measuring **4 realistic buyer intents per keyword** (*Best overall, Best value/SMB, Enterprise/pro tier, and Trusted websites/reviews*), naive prompting spends ~95% of its token budget repeating brand names inside long markdown essays:

```text
NAIVE FULL-TEXT PROMPTING (4 Separate Chats + Extractor = ~$708 / 1,000 Keywords)
┌─────────────────────────────────────────────────────────────────────────────┐
│ Chat 1 ("Best overall?")    -> 3 web searches -> 1,480 tokens of prose      │
│ Chat 2 ("Best value/SMB?")  -> 4 web searches -> 1,390 tokens of prose      │
│ Chat 3 ("Enterprise/pro?")  -> 4 web searches -> 1,520 tokens of prose      │
│ Chat 4 ("Where to buy?")    -> 3 web searches -> 1,450 tokens of prose      │
│ + Call 5 (JSON Extractor)   -> Re-reads all 4 essays just to parse entities │
├─────────────────────────────────────────────────────────────────────────────┤
│ FOOTPRINT PER KEYWORD: ~5,840 output tokens + 14 web searches               │
└─────────────────────────────────────────────────────────────────────────────┘

CODEBOOK v6 PROTOCOL (1 Grounded Search + Integer IDs = ~$36-$59 / 1,000 Kws)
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

### The 4 Prompt-Engineering Mechanics

1. **Single-Search 4-Intent Multiplexing (`A1..A4`):** Locks tool execution to 1 live web search per keyword/model and evaluates 4 orthogonal buyer intents inside one grounded context window (`-95.9%` search executions).
2. **Integer Pointer Dictionary (`Line D`):** Declares each entity name and root domain once, then emits pure integer rank vectors (`1>4>3>5`), eliminating redundant string generation (`1,311` -> `58` output tokens/prompt).
3. **Inline Entity Role Taxonomy (`#B`, `#P`, `#M`, `#S`):** Classifies every entity at generation time so review directories never distort commercial brand Share of Voice:
   - **`#B` (Brand):** Product maker, software vendor, or platform *(Commercial SoV)*
   - **`#P` (Provider):** Multi-brand retailer, store, agency, or service provider *(Commercial SoV)*
   - **`#M` (Marketplace / Portal):** Review aggregator or directory such as G2, Capterra, Amazon, or Reddit *(Portal Share)*
   - **`#S` (Source / Authority):** Editorial publication, analyst firm, or standards body *(Authority Share)*
4. **0-Token Grounding Citation Harvesting + `>1,024`-Token Prefix Caching:** Forbids inline URLs in generated text (zero hallucinated links, zero URL tokens), extracts real visited URLs and fan-out queries directly from OpenAI/Gemini grounding metadata, and keeps a static `>1,024`-token system prefix for 90-95% input cache hits.

Each rank position receives empirically calibrated decay points (`#1 = 1.00`, `#2 = 0.66`, `#3 = 0.45`, `#4 = 0.31`, `#5 = 0.21`, `#6 = 0.14`, `#7 = 0.10`, `#8 = 0.07`).

---

## Empirical Proof: 360 Real Consumer Chats vs. 90 `Codebook v6` Probes

To test whether extreme output compression introduces ranking bias, I ran **360 unconstrained, full-text consumer chats** across `gpt-6.2-sol`, `gemini-4-carbon`, and `gemini-4-hydrogen` (30 stratified English keywords x 4 separate buyer sessions x 3 live grounded models) with zero formatting rules, extracted rankings via 360 deterministic passes, and compared the winners head-to-head against **90 single-call `Codebook v6` probes**.

All 360 raw chat transcripts and 90 paired Codebook outputs are committed in [`public/ground-truth-30.json`](./public/ground-truth-30.json). Full methodology and limitations: **[www.fullmention.com/research/](https://www.fullmention.com/research/)** (raw markdown: **[research.md](https://www.fullmention.com/research.md)**).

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

Every pre-loaded benchmark in [`public/benchmarks-900-live.json`](./public/benchmarks-900-live.json) comes from **100% real live OpenAI and Google Gemini API calls** (zero synthetic data):

| 100-Keyword Industry Benchmark (`300` Calls / `1,200` Prompts Each) | Target Commercial SoV | Pure Text Output Tokens | Avg Output / Prompt | Actual 3-Model Spend |
| :--- | :---: | :---: | :---: | :---: |
| **Fintech & Payments - `Stripe` (`100` keywords)** | **24.8%** | `65,604` tok | `55` tok / prompt | **`$5.92`** |
| **B2B SaaS & CRM - `HubSpot` (`100` keywords)** | **12.9%** | `68,076` tok | `57` tok / prompt | **`$5.77`** |
| **Retail & E-Commerce - `Sephora` (`100` keywords)** | **9.5%** | `77,793` tok | `65` tok / prompt | **`$6.18`** |
| **TOTAL (`300` Keywords / `900` Calls / `3,600` Prompts)** | - | **`211,473` tok** | **`59` tok / prompt** | **`$17.87`** *(vs. ~$212 naive)* |

---

## Where Compression Trades Off & The 98/2 Hybrid Pattern

No compression protocol is lossless. Three concrete boundaries to test against:

1. **Quantitative Ranks vs. Qualitative Prose:** `Codebook v6` measures *who* ranks in positions 1 to 8 across `A1..A4` and *which URLs* grounded the answer, not paragraph-level brand framing. In production, pair it in a **98/2 Hybrid Funnel**: run `Codebook v6` across 100% of your keywords for macro radar, then run unconstrained full-chat probes (`--mode hybrid --deep-dive-gaps 15`) on only the top 15-20 gap keywords where you need qualitative copy/positioning forensics (~90% total cost savings vs. 100% full chats).
2. **Retail Multi-Search Variance (`94.01%` vs. `99.06%`):** In B2B SaaS and Fintech, 1 grounded web search matches 4 uncapped searches at 98.7% to 99.1% cosine similarity. In fragmented retail/e-commerce queries with dozens of SKUs, capping search fan-out yields 94.01% macro cosine with minor single-prompt long-tail rank jitter.
3. **Stateless API vs. Personalized Chat History:** Both control chats and `Codebook v6` probes measure clean, stateless grounded API responses without personal cookies or user memory.

---

## Reproduce or Test the Concept Yourself

### Option 1: Steal the Prompt Directly (No Repo Needed)

Copy [`src/core/prompt.ts`](./src/core/prompt.ts) and [`src/core/parser.ts`](./src/core/parser.ts) into your own Python, Node, or notebook script and benchmark `Codebook v6` against unconstrained full chats on your own vertical.

### Option 2: Run Locally via Native Node CLI (`Node.js >= 22.18.0`)

Node 22.18+ executes TypeScript natively with zero extra build step:

```bash
git clone https://github.com/riisager/fullmention-token-saver.git
cd fullmention-token-saver
npm install

# Run strict TypeScript check + all 18 Vitest unit & empirical benchmark tests
npm run typecheck
npm test

# Preview exact API call & token/cost math with zero API spend (--dry-run)
npm run scan -- --preset fintech_stripe --dry-run

# Run a Codebook v6 batch scan on your own keywords (auto-resumes from --out JSON)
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

### Option 3: Reference Web Explorer (No Install)

If you want to inspect all 360 real chats and 900 live probes interactively - or test the protocol on your own keywords without writing glue code - a stateless reference runner is hosted at **[https://app.fullmention.com](https://app.fullmention.com)** (optional API keys stay strictly in browser tab RAM and pass through a zero-database Cloudflare Worker).

---

## Repository Architecture

`src/core/` has zero runtime dependencies (no Cloudflare, Node, or React imports), and `src/providers/` uses only Web-Standard `fetch()` with strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`, `0` `any` casts):

```text
src/
├── core/                      # Pure, zero-dependency Codebook v6 prompt & parser library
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
├── benchmarks/                # 100% real API datasets (zero synthetic data)
│   ├── catalog/               # Pure 100-keyword catalogs: sephora.ts, hubspot.ts, stripe.ts
│   ├── presets.ts             # Hydrates all 900 real live API calls through core/parser.ts
│   └── groundTruth.ts         # 30-keyword / 360-real-chat Ground-Truth validation metadata
├── cli/                       # Native Node 22.18+ CLI batch scanner
│   ├── args.ts                # Argument parser, .dev.vars loader & help reference
│   └── scan.ts                # Parallel worker-pool, checkpoint resume & --mode hybrid runner
├── worker/                    # Stateless zero-database Cloudflare Worker proxy
│   ├── env.ts                 # Explicit zero-database Worker environment contract
│   └── index.ts               # Hono routes (/api/health, /api/estimate, /api/verify-key, /api/probe, /api/full-chat)
└── app/                       # Reference React 19 UI for inspecting datasets & running test batches
.github/workflows/ci.yml       # Automated typecheck, 18 Vitest tests, CLI dry-run & build CI
tests/                         # 6 Vitest suites: parser, serializers, providers, worker, CLI & benchmarks
public/
├── benchmarks-900-live.json   # All 900 real live grounded Codebook v6 API responses (3 x 100 kws)
└── ground-truth-30.json       # 360 real live consumer chat excerpts + 90 Codebook v6 outputs
```

---

## Author & License

Published under MIT by **Søren Riisager** (20+ years in technical SEO and web architecture):

- **Protocol Spec & 360-Chat Study:** [www.fullmention.com](https://www.fullmention.com) · [www.fullmention.com/research/](https://www.fullmention.com/research/)
- **LinkedIn:** [linkedin.com/in/riisager](https://www.linkedin.com/in/riisager)
- **Other Technical SEO Utilities:** [tulabot.com](https://tulabot.com)

MIT License - Copyright (c) 2026 [Søren Riisager](https://www.linkedin.com/in/riisager). See [LICENSE](./LICENSE).
