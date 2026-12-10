# FullMention Token-Saver PoC ⚡️

> **Why pay AI to write 4 long essays when "jersey numbers" give the exact same Share-of-Voice scoreboard for 95.6% fewer output tokens?**

[![CI](https://github.com/riisager/fullmention-token-saver/actions/workflows/ci.yml/badge.svg)](https://github.com/riisager/fullmention-token-saver/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-06b6d4.svg)](./LICENSE)
[![Live Web Runner](https://img.shields.io/badge/Live_BYOK_Runner-app.fullmention.com-10b981.svg)](https://app.fullmention.com)
[![Guides & Skills](https://img.shields.io/badge/Free_Guides_%26_Skills-fullmention.com-3b82f6.svg)](https://www.fullmention.com)
[![Runtime: Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-Stateless_Zero--DB-f59e0b.svg)](./wrangler.jsonc)

An open-source proof of concept showing how to measure **real, live-grounded AI Share of Voice** across **ChatGPT (`gpt-6.2-sol`)**, **Gemini App (`gemini-4-carbon`)**, and **Google AI Overviews (`gemini-4-hydrogen`)** at **~95% lower token and search-tool spend** — without sacrificing real-world accuracy.

**No login. No database. No Stripe. Zero server-side API key storage.**

![FullMention Visual Guide — Jersey Numbers vs. 4 Long Essays](./docs/screenshots/visual-guide-hero.png)

---

## 🧠 Explain It Like I'm 10 (The 15-Second Visual Idea)

AI companies charge you for **every single word** the model writes, plus **every web search** it triggers.

If you want to know who ChatGPT and Gemini recommend across **4 realistic buyer questions** per keyword (*Best overall? Best on a budget? Best for pros? Best website to buy today?*):

```text
❌ THE OLD EXPENSIVE WAY (4 Separate Chats = 4 Giant Walls of Text)
┌─────────────────────────────────────────────────────────────────────────┐
│ Chat 1 ("Best overall?")    -> 3 web searches -> 1,480 words of fluff   │
│ Chat 2 ("Best on budget?")  -> 4 web searches -> 1,390 words of fluff   │
│ Chat 3 ("Best for pros?")   -> 4 web searches -> 1,520 words of fluff   │
│ Chat 4 ("Where to buy?")    -> 3 web searches -> 1,450 words of fluff   │
│ + Call 5 (JSON Extractor)   -> Reads all 4 essays just to count brands  │
├─────────────────────────────────────────────────────────────────────────┤
│ BILL FOR 1 KEYWORD: ~5,840 output tokens + 14 searches (~$708 / 1k kws) │
└─────────────────────────────────────────────────────────────────────────┘

✅ THE FULLMENTION TRICK (1 Web Search + "Jersey Numbers" = 6 Tiny Lines)
┌─────────────────────────────────────────────────────────────────────────┐
│ Step 1: Do ONE live web search & give every brand a jersey number ONCE: │
│   D:1=Stripe@stripe.com#B,2=Adyen@adyen.com#B,3=Square@squareup.com#B,  │
│     4=PayPal@paypal.com#B,5=Braintree@braintreepayments.com#B,          │
│     6=Helcim@helcim.com#B,7=G2@g2.com#M                                 │
│                                                                         │
│ Step 2: Answer all 4 buyer questions using ONLY jersey numbers:         │
│   A1:1>4>3>5    (Best overall)                                          │
│   A2:6>3>1>4    (Best on a budget)                                      │
│   A3:2>1>5>4    (Best for enterprise/pros)                              │
│   A4:1>3>7>4    (Best websites to sign up / compare today)              │
│                                                                         │
│ Step 3: Read cited URLs straight from the API search receipt (0 words!) │
├─────────────────────────────────────────────────────────────────────────┤
│ BILL FOR 1 KEYWORD: ~176–232 output tokens + 1 search (~$36–$58 / 1k)   │
└─────────────────────────────────────────────────────────────────────────┘
```

```mermaid
flowchart LR
  KW["1 Keyword"] --> WS["1 Live Web Search"]
  WS --> D["Line D: Assign Jersey Numbers (#1..#9)"]
  D --> A["Lines A1..A4: Rank 4 Buyer Podiums (1>4>3>5)"]
  WS --> META["API Grounding Metadata (0 Output Tokens)"]
  A --> SOV["Calibrated Share of Voice %"]
  META --> CIT["Cited Domains & Gap URLs"]
```

### How Jersey Numbers Turn Into "Share of Voice %"
Being recommended **1st** matters far more than being 5th. Each podium position earns empirically calibrated rank-decay points (`#1 = 1.00`, `#2 = 0.66`, `#3 = 0.45`, `#4 = 0.31`, `#5 = 0.21`, `#6 = 0.14`), and every entity carries a role tag so review portals never pollute brand market share:
- `#B` — **Brand / Product Maker / SaaS Platform** *(competes in Commercial SoV)*
- `#P` — **Multi-Brand Retailer / Service Provider** *(competes in Commercial SoV)*
- `#M` — **Marketplace / Review Portal** *(G2, Amazon, Reddit — tracked as Portal Share)*
- `#S` — **Authority / Editorial / Standards Source** *(Allure, Gartner, PCI SSC — tracked as Authority SoV)*

---

## 🔬 Does the 6-Line Shortcut Match Real Long AI Chats? (Tested on 360 Live Chats)

We didn't guess. We ran **360 real, unconstrained, full-text consumer chats** across `gpt-6.2-sol`, `gemini-4-carbon`, and `gemini-4-hydrogen` (30 stratified English keywords × 4 natural buyer prompts × 3 models) and compared the winners head-to-head against **90 single-call `Codebook v6` probes**.

All 360 raw chat excerpts and 90 Codebook responses are committed in [`public/ground-truth-30.json`](./public/ground-truth-30.json) so anyone can audit or re-run the math.

![Empirical Ground-Truth Proof — 360 Real Chats vs. 90 Codebook v6 Calls](./docs/screenshots/ground-truth-360-chats.png)

### 1. Accuracy Across 3 Global Industries (`120 Real Chats` vs. `30 Shortcut Calls` per Industry)

| Industry Benchmark Group | 120 Real Long Chats (Ground Truth SoV) | `Codebook v5` (Initial) | **`Codebook v6` (Fine-Tuned)** | Signed Bias (`v6` vs. Chats) | **Macro Market Cosine Similarity** |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **💳 Fintech — `Stripe` (`stripe.com`)** | **31.4%** | 27.0% *(-4.4pp)* | **31.6%** | **+0.2 pp** | **98.74%** |
| **💻 B2B SaaS — `HubSpot` (`hubspot.com`)** | **25.3%** | 23.3% *(-2.0pp)* | **23.4%** | **-1.9 pp** | **99.06%** |
| **🧴 E-Commerce — `Sephora` (`sephora.com`)** | **8.4%** | 11.6% *(+3.2pp)* | **9.2%** | **+0.8 pp** | **94.01%** |

### 2. Measured Token & Cost Savings (Actual OpenAI & Google `usage` Counters)

| Metric (30 Keywords × 3 Models = 360 Buyer Prompts) | 360 Real Long Chats + JSON Extraction | 90 `Codebook v6` Calls | Measured Savings |
| :--- | :---: | :---: | :---: |
| **LLM API Calls** | `720` (`360` chats + `360` extractors) | **`90`** single-pass calls | **-87.5% API calls** |
| **Live Web Search Tool Calls** | `1,457` searches | **`60`** locked searches | **-95.9% search calls** |
| **Pure Text Output Tokens** | `471,845` tok (`1,311` / prompt) | **`20,843`** tok (**`58` / prompt**) | **-95.6% output tokens** |
| **Total Generated Tokens (Text + Reasoning)** | `707,161` tok | **`32,458`** tok | **-95.4% generated tokens** |
| **Cached Input Prefix Tokens** | `0` | **`188,938`** (`>1,024`-tok prefix cache) | **90–95% input cache hit** |
| **Actual Measured Realtime Cost (30 Kws)** | **`$21.24`** (`$708` / 1,000 kws) | **`$1.77`** (`$58.90` / 1k live · `~$36` batch) | **-91.7% realtime cost** |

### 3. Full 300-Keyword Live Benchmark (`900` Grounded API Calls · `3,600` Buyer Prompts)

Every pre-loaded benchmark in the app ([`public/benchmarks-900-live.json`](./public/benchmarks-900-live.json)) comes from **100% real live OpenAI & Google API calls** (captured December 9, 2026 across `gpt-6.2-sol`, `gemini-4-carbon`, and `gemini-4-hydrogen`):

![Live 100-Keyword Stripe Benchmark — 300 Grounded API Calls](./docs/screenshots/live-benchmark-stripe.png)

| Full 100-Keyword Industry Group (`300` Live Probes / `1,200` Buyer Prompts Each) | Target Brand Commercial SoV | Pure Text Output Tokens | Avg Output / Buyer Prompt | Total Actual 3-Model Spend |
| :--- | :---: | :---: | :---: | :---: |
| **🧴 E-Commerce & Retail — `Sephora` (`100` keywords)** | **9.5%** | `77,793` tok | `65` tok / prompt | **`$6.18`** |
| **💻 B2B SaaS & CRM — `HubSpot` (`100` keywords)** | **12.9%** | `68,076` tok | `57` tok / prompt | **`$5.77`** |
| **💳 Fintech & Payment APIs — `Stripe` (`100` keywords)** | **24.8%** | `65,604` tok | `55` tok / prompt | **`$5.92`** |
| **TOTAL (`300` Keywords · `900` Calls · `3,600` Prompts)** | — | **`211,473` tok** | **`59` tok / prompt** | **`$17.87`** *(vs. ~$212 naive)* |

> 💡 **Free Gemini Bonus:** Every Google Gemini API key includes **5,000 free Google Search groundings/month**. Since each grounded call evaluates 4 buyer prompts, **1,000 keywords across both Gemini 4 Carbon & Hydrogen (`2,000` searches = `8,000` buyer prompts) incur `$0.00` in search fees!**

---

## 🔒 Zero-Storage BYOK Architecture (Test 1 to 1,000+ Keywords Safely)

Want to test **100 or 1,000 of your own keywords** on the hosted demo or locally?

1. **Zero Server Storage:** Your OpenAI (`sk-...`) or Gemini (`AIza...`) key lives **only in your browser tab's RAM** (React state). It is forwarded per single-keyword probe via `X-OpenAI-Key` / `X-Gemini-Key` to a ~190-line stateless Cloudflare Worker ([`src/worker/index.ts`](./src/worker/index.ts)) with **no database bindings, no cookies, and zero key logging**.
2. **Browser Worker-Pool + `IndexedDB` Checkpointing:** Instead of a monolithic backend job that hits serverless timeouts, your browser runs `3x`–`10x` parallel probes with automatic `429/503` backoff and saves every finished probe to your browser's own **`IndexedDB`** — complete with **Pause, Resume, and CSV/JSON Export**.
3. **Instant Demo Mode (0 Keys Required):** Includes **3 × 100-keyword English benchmarks** (`Sephora`, `HubSpot`, `Stripe` = 300 keywords / 3,600 buyer prompts) plus the **360 Real Chats Proof** viewer right out of the box.

---

## 🚀 Quickstart: Live Web App, CLI, or Self-Hosted Cloudflare Worker

### Option A: Use the Hosted Zero-Storage Web Runner (0 Setup)
Open **[https://app.fullmention.com](https://app.fullmention.com)** to explore all 900 live API probes + 360 real chats, or paste your own OpenAI / Gemini API key in browser RAM to run 1 to 1,000+ keywords and export JSON/CSV.

### Option B: Run Locally or Automate Weekly Scans via CLI / GitHub Actions

```bash
git clone https://github.com/riisager/fullmention-token-saver.git
cd fullmention-token-saver
npm install

# Run the 14 unit, CLI & empirical Ground-Truth benchmark tests
npm test
npm run typecheck

# Preview token & cost estimate from terminal (--dry-run calls zero external APIs)
npm run scan -- --preset fintech_stripe --dry-run

# Run a headless CLI batch scan (supports incremental checkpoint resume + CSV export)
OPENAI_API_KEY=sk-... GEMINI_API_KEY=AIza... npm run scan -- \
  --brand "Stripe" \
  --domain "stripe.com" \
  --keywords keywords.txt \
  --out stripe-sov.json \
  --csv stripe-sov.csv

# Or run the 98/2 Hybrid Funnel: Codebook v6 radar across all keywords + unconstrained
# Full-Chat Deep Dives automatically on your top 15 lowest-SoV gap keywords!
OPENAI_API_KEY=sk-... GEMINI_API_KEY=AIza... npm run scan -- \
  --brand "Stripe" \
  --domain "stripe.com" \
  --keywords keywords.txt \
  --mode hybrid \
  --deep-dive-gaps 15 \
  --out stripe-hybrid.json

# Or launch the local Vite + Cloudflare Worker Web UI
npm run dev
```

### Option C: Deploy Your Own Private Stateless Instance (Cloudflare Free Tier)

Because there are **zero** D1 databases, Queues, or KV namespaces to provision, deploying to any free Cloudflare account is one command (or 1 click):

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/riisager/fullmention-token-saver)

```bash
npm run deploy
```

---

## 📂 Repository Structure

Clean 5-layer separation (`src/core` has zero Cloudflare, Node, or React imports, and `src/providers` uses only Web-Standard `fetch()` so both the Cloudflare Worker and Node CLI share one single source of truth):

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
└── app/                       # Modular React 19 UI (every module <365 lines, single-responsibility)
    ├── pages/                 # VisualGuidePage, BenchmarkPage, GroundTruthPage, MatrixPage, LiveRunnerPage, ArchitecturePage
    ├── components/            # BrandLogo, Primitives, Sidebar, CodebookDrawer, FullChatDeepDivePanel, Leaderboards & Drawers
    ├── hooks/                 # useTheme & useByokRunner (worker-pool + IndexedDB checkpoints)
    ├── lib/                   # idbStore.ts, probeClient.ts & browser download exporters
    └── App.tsx                # Lean top-level application shell
.github/workflows/ci.yml       # Automated typecheck, Vitest, CLI dry-run & production build CI
tests/                         # Focused Vitest suite: parser, providers, worker, CLI & live benchmarks
public/
├── benchmarks-900-live.json   # All 900 real live grounded Codebook v6 API responses (3 x 100 kws)
└── ground-truth-30.json       # 360 real live consumer chat excerpts + 90 Codebook v6 outputs
```

---

## 📚 Free Guides, Benchmark Study & 16 AI Analysis Skills (`fullmention.com`)

FullMention is **100% free and MIT open-source** (no paid plans, no gated features, no account walls).

Visit **[www.fullmention.com](https://www.fullmention.com)** for:
- **2-Minute BYOK Setup Guide:** Step-by-step instructions to claim Google's 5,000 free monthly Gemini Search groundings + OpenAI key setup and run your first 100-keyword scan for $0 to ~$6
- **360-Chat Empirical Research Study & 98/2 Hybrid Methodology:** Full methodology, prompt calibration notes (`Codebook v5 -> v6`), and how to combine 1,000-keyword `Codebook v6` radar sweeps with surgical Full-Chat Deep Dives on your top 15-20 gap keywords
- **16 Free Claude / ChatGPT / Cursor Analysis Skills (`/skills/`):** Drop the `.json` file exported from this tool into Claude, ChatGPT, or Cursor with our plug-and-play Skill prompts (including **Gap Analysis** and **Full-Chat Context & Positioning Audit**) to generate **Competitor Citation Gap Plans, Positioning Forensics, 30-Day GEO Action Plans, and interactive HTML BI Dashboards**

---

## 👨‍💻 Author & More Free No-Login SEO / AI Micro-Tools

Built by **Søren Riisager** (20+ years in technical SEO, web architecture, and LLM visibility):

- **LinkedIn:** [linkedin.com/in/riisager](https://www.linkedin.com/in/riisager) - connect for technical SEO, GEO benchmarks, and AI search experiments
- **Riisager's Toolbox (`tulabot.com`):** [tulabot.com](https://tulabot.com) - fast, free, no-login technical SEO & AI micro-tools (Bulk HTTP Status & Redirect Checker for 100k+ URLs, AI Redirect Mapper, Webpage-to-Markdown, and localized unpersonalized SERP tools)
- **FullMention Guides & Skills:** [www.fullmention.com](https://www.fullmention.com) - free playbooks, research benchmarks, and analysis skills for this MIT tool

## License

MIT © [Søren Riisager](https://www.linkedin.com/in/riisager) · [FullMention](https://fullmention.com) · [TulaBot](https://tulabot.com)
