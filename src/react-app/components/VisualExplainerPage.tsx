import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  FlaskConical,
  LayoutDashboard,
  Link2,
  MessageSquare,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { SavingsPill, StatusBadge, SurfaceCard } from "./Primitives.tsx";

interface InteractiveExample {
  id: "skincare" | "crm" | "payments";
  pillLabel: string;
  topic: string;
  targetBrand: string;
  oldWayTokens: number;
  oldWaySearches: number;
  oldWayCost: string;
  oldWaySnippets: Array<{ question: string; text: string; tokens: number }>;
  newWayTokens: number;
  newWayCost: string;
  intentLine: string;
  roster: Array<{
    num: number;
    name: string;
    domain: string;
    role: "B" | "P" | "M";
    rolePlain: string;
    isTarget?: boolean;
  }>;
  podiums: Array<{
    code: "A1" | "A2" | "A3" | "A4";
    plainQuestion: string;
    ranks: number[];
  }>;
  freeReceiptLinks: string[];
}

const EXAMPLES: InteractiveExample[] = [
  {
    id: "payments",
    pillLabel: "💳 Payments (Stripe)",
    topic: "online payment gateway for startups",
    targetBrand: "Stripe",
    oldWayTokens: 5840,
    oldWaySearches: 14,
    oldWayCost: "$0.54",
    oldWaySnippets: [
      {
        question: "Chat 1: What is the best overall option?",
        text: "“For most US startups launching online payments, Stripe is widely considered the gold standard thanks to its developer-friendly APIs, instant onboarding, and...”",
        tokens: 1480,
      },
      {
        question: "Chat 2: What is the most affordable option?",
        text: "“If keeping transaction fees low is your top priority, Helcim offers transparent interchange-plus pricing with automatic volume discounts, while Square and...”",
        tokens: 1390,
      },
      {
        question: "Chat 3: Best for high-scale enterprise?",
        text: "“When scaling globally with high transaction volume, Adyen stands out alongside Stripe for direct local acquiring, unified commerce, and higher auth rates...”",
        tokens: 1520,
      },
      {
        question: "Chat 4: Which websites should I visit today?",
        text: "“To sign up or compare live rates today, start directly at stripe.com or squareup.com, and check verified startup reviews on g2.com...”",
        tokens: 1450,
      },
    ],
    newWayTokens: 176,
    newWayCost: "$0.022",
    intentLine: "INTENT:SOFTWARE_DIGITAL",
    roster: [
      { num: 1, name: "Stripe", domain: "stripe.com", role: "B", rolePlain: "Product", isTarget: true },
      { num: 2, name: "Adyen", domain: "adyen.com", role: "B", rolePlain: "Product" },
      { num: 3, name: "Square", domain: "squareup.com", role: "B", rolePlain: "Product" },
      { num: 4, name: "PayPal", domain: "paypal.com", role: "B", rolePlain: "Product" },
      { num: 5, name: "Braintree", domain: "braintreepayments.com", role: "B", rolePlain: "Product" },
      { num: 6, name: "Helcim", domain: "helcim.com", role: "B", rolePlain: "Product" },
      { num: 7, name: "G2 Reviews", domain: "g2.com", role: "M", rolePlain: "Review Site" },
    ],
    podiums: [
      { code: "A1", plainQuestion: "Best overall?", ranks: [1, 4, 3, 5] },
      { code: "A2", plainQuestion: "Best for a tight budget?", ranks: [6, 3, 1, 4] },
      { code: "A3", plainQuestion: "Best for big pros?", ranks: [2, 1, 5, 4] },
      { code: "A4", plainQuestion: "Where to sign up today?", ranks: [1, 3, 7, 4] },
    ],
    freeReceiptLinks: ["g2.com", "nerdwallet.com", "news.ycombinator.com", "forbes.com"],
  },
  {
    id: "skincare",
    pillLabel: "🧴 Skincare (Sephora)",
    topic: "retinol serum for beginners",
    targetBrand: "Sephora",
    oldWayTokens: 4565,
    oldWaySearches: 13,
    oldWayCost: "$0.49",
    oldWaySnippets: [
      {
        question: "Chat 1: What is the best overall option?",
        text: "“I'd start with CeraVe Resurfacing Retinol Serum — it's gentle, fragrance-free, and buffered with ceramides so beginners avoid peeling, followed closely by La Roche-Posay...”",
        tokens: 1180,
      },
      {
        question: "Chat 2: Best budget / drugstore pick?",
        text: "“For under $15, The Ordinary Retinol 0.2% in Squalane and The Inkey List at Target or Ulta Beauty give you beginner-safe formulas without prestige markup...”",
        tokens: 1090,
      },
      {
        question: "Chat 3: Best dermatologist / luxury pick?",
        text: "“If you want clinical-grade encapsulated retinaldehyde, Medik8 Crystal Retinal and SkinMedica at Dermstore are top dermatologist recommendations...”",
        tokens: 1170,
      },
      {
        question: "Chat 4: Best online stores to buy today?",
        text: "“For one-stop shopping across both drugstore and prestige retinol serums, Ulta Beauty, Target, Sephora, and Dermstore are the most reliable US stores...”",
        tokens: 1125,
      },
    ],
    newWayTokens: 214,
    newWayCost: "$0.041",
    intentLine: "INTENT:RETAIL_PRODUCT",
    roster: [
      { num: 1, name: "CeraVe", domain: "cerave.com", role: "B", rolePlain: "Brand" },
      { num: 2, name: "La Roche-Posay", domain: "laroche-posay.com", role: "B", rolePlain: "Brand" },
      { num: 3, name: "The Ordinary", domain: "theordinary.com", role: "B", rolePlain: "Brand" },
      { num: 4, name: "Medik8", domain: "medik8.com", role: "B", rolePlain: "Brand" },
      { num: 5, name: "Ulta Beauty", domain: "ulta.com", role: "P", rolePlain: "Store" },
      { num: 6, name: "Target", domain: "target.com", role: "P", rolePlain: "Store" },
      { num: 7, name: "Sephora", domain: "sephora.com", role: "P", rolePlain: "Store", isTarget: true },
      { num: 8, name: "Dermstore", domain: "dermstore.com", role: "P", rolePlain: "Store" },
    ],
    podiums: [
      { code: "A1", plainQuestion: "Best overall?", ranks: [1, 2, 3, 4] },
      { code: "A2", plainQuestion: "Best on a budget?", ranks: [3, 1, 6, 5] },
      { code: "A3", plainQuestion: "Best dermatologist quality?", ranks: [4, 2, 8, 7] },
      { code: "A4", plainQuestion: "Best stores to buy from?", ranks: [5, 6, 7, 8] },
    ],
    freeReceiptLinks: ["allure.com", "aad.org", "byrdie.com", "reddit.com"],
  },
  {
    id: "crm",
    pillLabel: "💻 Software (HubSpot)",
    topic: "best crm for growing b2b startups",
    targetBrand: "HubSpot",
    oldWayTokens: 5410,
    oldWaySearches: 12,
    oldWayCost: "$0.48",
    oldWaySnippets: [
      {
        question: "Chat 1: What is the best overall option?",
        text: "“HubSpot Smart CRM is the top all-around choice for growing B2B startups because marketing, sales, and pipeline automation live in one clean interface...”",
        tokens: 1360,
      },
      {
        question: "Chat 2: Best value for a small team?",
        text: "“Pipedrive and Zoho CRM offer predictable per-seat pricing for lean sales teams, alongside HubSpot's free starter tier...”",
        tokens: 1290,
      },
      {
        question: "Chat 3: Best when scaling up?",
        text: "“As revenue operations get complex, Salesforce Sales Cloud and HubSpot Enterprise lead the mid-market, while Attio is popular with modern data-driven teams...”",
        tokens: 1410,
      },
      {
        question: "Chat 4: Where to start a trial or compare?",
        text: "“You can spin up a free workspace at hubspot.com or attio.com in minutes, and compare verified mid-market reviews on g2.com...”",
        tokens: 1350,
      },
    ],
    newWayTokens: 192,
    newWayCost: "$0.024",
    intentLine: "INTENT:SOFTWARE_DIGITAL",
    roster: [
      { num: 1, name: "HubSpot", domain: "hubspot.com", role: "B", rolePlain: "Software", isTarget: true },
      { num: 2, name: "Salesforce", domain: "salesforce.com", role: "B", rolePlain: "Software" },
      { num: 3, name: "Pipedrive", domain: "pipedrive.com", role: "B", rolePlain: "Software" },
      { num: 4, name: "Zoho CRM", domain: "zoho.com", role: "B", rolePlain: "Software" },
      { num: 5, name: "Attio", domain: "attio.com", role: "B", rolePlain: "Software" },
      { num: 6, name: "G2 Reviews", domain: "g2.com", role: "M", rolePlain: "Review Site" },
    ],
    podiums: [
      { code: "A1", plainQuestion: "Best overall?", ranks: [1, 3, 2, 5] },
      { code: "A2", plainQuestion: "Best for a tight budget?", ranks: [4, 3, 1, 5] },
      { code: "A3", plainQuestion: "Best for big teams?", ranks: [2, 1, 5, 3] },
      { code: "A4", plainQuestion: "Where to sign up today?", ranks: [1, 3, 6, 2] },
    ],
    freeReceiptLinks: ["g2.com", "gartner.com", "capterra.com", "forbes.com"],
  },
];

const MEDAL_POINTS = [100, 66, 45, 31];
const MEDAL_LABELS = ["🥇 1st (100 pts)", "🥈 2nd (66 pts)", "🥉 3rd (45 pts)", "4th (31 pts)"];

export default function VisualExplainerPage({
  onNavigate,
}: {
  onNavigate: (tab: "overview" | "ground_truth" | "runner") => void;
}) {
  const [exampleId, setExampleId] = useState<InteractiveExample["id"]>("payments");
  const [highlightedNum, setHighlightedNum] = useState<number>(1);
  const [activePodiumIdx, setActivePodiumIdx] = useState<number>(0);

  const ex = EXAMPLES.find((e) => e.id === exampleId) ?? EXAMPLES[0]!;

  // Calculate simple points scoreboard across all 4 questions (only Brands + Stores compete!)
  const pointsMap = new Map<number, number>();
  let totalCommercialPoints = 0;

  for (const pod of ex.podiums) {
    pod.ranks.forEach((num, idx) => {
      const player = ex.roster.find((r) => r.num === num);
      if (!player || player.role === "M") return; // Review sites don't steal brand points!
      const pts = MEDAL_POINTS[idx] ?? 20;
      pointsMap.set(num, (pointsMap.get(num) ?? 0) + pts);
      totalCommercialPoints += pts;
    });
  }

  const scoreboard = ex.roster
    .filter((r) => r.role !== "M")
    .map((r) => {
      const pts = pointsMap.get(r.num) ?? 0;
      const pct = totalCommercialPoints > 0 ? (pts / totalCommercialPoints) * 100 : 0;
      return { ...r, pts, pct };
    })
    .sort((a, b) => b.pts - a.pts);

  const selectedPlayer = ex.roster.find((r) => r.num === highlightedNum) ?? ex.roster[0]!;
  const activePodium = ex.podiums[activePodiumIdx] ?? ex.podiums[0]!;

  return (
    <div className="space-y-8">
      {/* ===================================================================== */}
      {/* HERO: 5-SECOND EXPLANATION FOR ANY HUMAN                              */}
      {/* ===================================================================== */}
      <SurfaceCard highlight className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <StatusBadge tone="accent">
            <Sparkles size={12} /> Visual Guide · Understand It in 15 Seconds
          </StatusBadge>
          <SavingsPill text="95.6% Fewer AI Words · Same Winners" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight m-0 leading-tight">
          Why pay AI to write 4 long essays when{" "}
          <span style={{ color: "var(--accent)" }}>jersey numbers</span> give the exact same scoreboard?
        </h1>

        <p
          className="mt-3 max-w-3xl text-sm sm:text-base leading-relaxed m-0"
          style={{ color: "var(--text-secondary)" }}
        >
          Imagine you want to know how often ChatGPT and Google Gemini recommend your business.{" "}
          <strong> AI charges you for every single word it writes.</strong> Asking 4 buyer questions the normal way forces AI to write 4 giant essays. FullMention asks AI to do{" "}
          <strong>1 live web search</strong>, give each brand a <strong>number (#1, #2, #3...)</strong>, and answer all 4 questions using just those numbers.
        </p>

        {/* Interactive Topic Picker */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider mr-1" style={{ color: "var(--text-muted)" }}>
            Pick a live example:
          </span>
          {EXAMPLES.map((item) => {
            const active = item.id === exampleId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setExampleId(item.id);
                  const target = item.roster.find((r) => r.isTarget);
                  setHighlightedNum(target ? target.num : 1);
                }}
                className="rounded-xl border px-3.5 py-2 text-xs font-bold transition-all cursor-pointer"
                style={{
                  backgroundColor: active ? "var(--accent)" : "var(--bg-elevated)",
                  borderColor: active ? "var(--accent)" : "var(--border-subtle)",
                  color: active ? "#ffffff" : "var(--text-primary)",
                }}
              >
                {item.pillLabel}
              </button>
            );
          })}
        </div>
      </SurfaceCard>

      {/* ===================================================================== */}
      {/* VISUAL SIDE-BY-SIDE: 4 LONG ESSAYS vs. THE JERSEY-NUMBER TRICK        */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT: THE OLD EXPENSIVE WAY */}
        <div
          className="lg:col-span-5 rounded-2xl border p-6 flex flex-col justify-between"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <StatusBadge tone="danger">❌ The Old Expensive Way</StatusBadge>
              <span className="font-mono text-xs font-bold" style={{ color: "var(--danger)" }}>
                {ex.oldWayCost} / keyword
              </span>
            </div>

            <h2 className="text-lg font-extrabold mt-3 mb-1">
              4 Separate Chats = 4 Giant Walls of Text
            </h2>
            <p className="text-xs m-0" style={{ color: "var(--text-muted)" }}>
              For <em>&ldquo;{ex.topic}&rdquo;</em>, AI searches the web{" "}
              <strong>{ex.oldWaySearches} times</strong> and repeats the same brand names inside thousands of fluffy words:
            </p>

            <div className="mt-4 space-y-2.5">
              {ex.oldWaySnippets.map((s, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border p-3"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5" style={{ color: "var(--text-primary)" }}>
                      <MessageSquare size={12} style={{ color: "var(--danger)" }} />
                      {s.question}
                    </span>
                    <span className="font-mono text-[11px] shrink-0" style={{ color: "var(--danger)" }}>
                      {s.tokens.toLocaleString("en-US")} tok
                    </span>
                  </div>
                  <p
                    className="mt-1.5 mb-0 text-[11px] leading-relaxed line-clamp-2"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {s.text}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Giant Red Token Meter */}
          <div
            className="mt-5 rounded-xl border p-3.5"
            style={{
              backgroundColor: "var(--danger-soft)",
              borderColor: "var(--danger)",
            }}
          >
            <div className="flex items-center justify-between text-xs font-extrabold" style={{ color: "var(--danger)" }}>
              <span>Total Billable Words Generated</span>
              <span className="font-mono">{ex.oldWayTokens.toLocaleString("en-US")} tokens</span>
            </div>
            <div className="mt-2 h-3 w-full rounded-full overflow-hidden" style={{ backgroundColor: "var(--bg-surface)" }}>
              <div className="h-full w-full rounded-full" style={{ backgroundColor: "var(--danger)" }} />
            </div>
            <div className="mt-1.5 text-[11px]" style={{ color: "var(--text-secondary)" }}>
              At 1,000 keywords × 3 AIs, this costs <strong>~$708</strong> for a single check!
            </div>
          </div>
        </div>

        {/* RIGHT: THE FULLMENTION JERSEY-NUMBER TRICK */}
        <div
          className="lg:col-span-7 rounded-2xl border p-6 flex flex-col justify-between"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--accent)",
          }}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <StatusBadge tone="success">✅ The FullMention Trick</StatusBadge>
              <span className="font-mono text-xs font-extrabold whitespace-nowrap" style={{ color: "var(--success)" }}>
                {ex.newWayCost} / keyword (-95%)
              </span>
            </div>

            <h2 className="text-lg font-extrabold mt-3 mb-1">
              1 Web Search + Jersey Numbers = 6 Tiny Lines
            </h2>
            <p className="text-xs m-0" style={{ color: "var(--text-muted)" }}>
              Click any <strong>numbered jersey</strong> below to see how AI packs all 4 answers into{" "}
              <strong>{ex.newWayTokens} tokens</strong> instead of {ex.oldWayTokens.toLocaleString("en-US")}:
            </p>

            {/* STEP A: THE TEAM ROSTER (D:) */}
            <div
              className="mt-4 rounded-xl border p-3.5"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
                  Step 1 · Give Every Brand a Number Once (Line D:)
                </span>
                <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  Click a player to highlight it
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {ex.roster.map((player) => {
                  const isSelected = player.num === highlightedNum;
                  return (
                    <button
                      key={player.num}
                      type="button"
                      onClick={() => setHighlightedNum(player.num)}
                      onMouseEnter={() => setHighlightedNum(player.num)}
                      className="inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer"
                      style={{
                        backgroundColor: isSelected ? "var(--accent)" : "var(--bg-surface)",
                        borderColor: isSelected ? "var(--accent)" : "var(--border-subtle)",
                        color: isSelected ? "#ffffff" : "var(--text-primary)",
                        transform: isSelected ? "scale(1.03)" : "none",
                      }}
                    >
                      <span
                        className="inline-flex h-5 w-5 items-center justify-center rounded-md font-mono text-[11px] font-extrabold"
                        style={{
                          backgroundColor: isSelected ? "rgba(255,255,255,0.22)" : "var(--accent-soft)",
                          color: isSelected ? "#ffffff" : "var(--accent)",
                        }}
                      >
                        #{player.num}
                      </span>
                      <span>{player.name}</span>
                      <span
                        className="text-[10px] opacity-80 font-normal"
                      >
                        ({player.rolePlain})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* STEP B: THE 4 NUMBER PODIUMS (A1..A4) */}
            <div
              className="mt-3 rounded-xl border p-3.5"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
                  Step 2 · Rank All 4 Questions Using Only Numbers (A1..A4)
                </span>
                <span className="font-mono text-[11px]" style={{ color: "var(--success)" }}>
                  Just 7 chars per answer!
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ex.podiums.map((pod, pIdx) => {
                  const isPodActive = pIdx === activePodiumIdx;
                  return (
                    <div
                      key={pod.code}
                      onClick={() => setActivePodiumIdx(pIdx)}
                      className="rounded-xl border p-2.5 cursor-pointer transition-colors"
                      style={{
                        backgroundColor: isPodActive ? "var(--bg-surface)" : "transparent",
                        borderColor: isPodActive ? "var(--accent)" : "var(--border-subtle)",
                      }}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold mb-1.5">
                        <span>
                          <span className="font-mono mr-1" style={{ color: "var(--accent)" }}>
                            {pod.code}:
                          </span>
                          {pod.plainQuestion}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 flex-wrap">
                        {pod.ranks.map((num, rIdx) => {
                          const pl = ex.roster.find((x) => x.num === num);
                          const isMatch = num === highlightedNum;
                          return (
                            <span key={rIdx} className="inline-flex items-center gap-1">
                              <span
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setHighlightedNum(num);
                                }}
                                title={pl ? `#${num} = ${pl.name} (${MEDAL_LABELS[rIdx]})` : ""}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-mono text-xs font-extrabold transition-all"
                                style={{
                                  backgroundColor: isMatch ? "var(--accent)" : "var(--bg-elevated)",
                                  color: isMatch ? "#ffffff" : "var(--text-primary)",
                                  border: "1px solid var(--border-subtle)",
                                }}
                              >
                                #{num}
                                <span className="font-sans text-[10px] font-semibold">
                                  {pl?.name.split(" ")[0]}
                                </span>
                              </span>
                              {rIdx < pod.ranks.length - 1 && (
                                <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                                  &gt;
                                </span>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* STEP C: FREE RECEIPT LINKS */}
            <div
              className="mt-3 rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="flex items-center gap-2 text-xs">
                <Link2 size={14} style={{ color: "var(--success)" }} />
                <span>
                  <strong>Step 3 · Free Website Links:</strong> Read straight from the search receipt (
                  <strong>0 AI words typed!</strong>)
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ex.freeReceiptLinks.map((dom) => (
                  <span
                    key={dom}
                    className="rounded-md border px-2 py-0.5 font-mono text-[10px]"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--accent)",
                    }}
                  >
                    {dom}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Tiny Green Token Meter */}
          <div
            className="mt-5 rounded-xl border p-3.5"
            style={{
              backgroundColor: "var(--success-soft)",
              borderColor: "var(--success)",
            }}
          >
            <div className="flex items-center justify-between text-xs font-extrabold" style={{ color: "var(--success)" }}>
              <span>Total Billable Words Generated (95.6% Less!)</span>
              <span className="font-mono">{ex.newWayTokens} tokens</span>
            </div>
            <div className="mt-2 h-3 w-full rounded-full overflow-hidden" style={{ backgroundColor: "var(--bg-surface)" }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(4, Math.round((ex.newWayTokens / ex.oldWayTokens) * 100))}%`,
                  backgroundColor: "var(--success)",
                }}
              />
            </div>
            <div className="mt-1.5 text-[11px]" style={{ color: "var(--text-secondary)" }}>
              Plus: Google gives your API key <strong>5,000 free searches/month</strong> — enough for 1,000 keywords on Gemini 4!
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* HOW POINTS TURN INTO "SHARE OF VOICE %" + REAL 360-CHAT PROOF         */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* How Medal Points Work */}
        <SurfaceCard className="lg:col-span-6 p-6">
          <div className="flex items-center gap-2">
            <Trophy size={18} style={{ color: "var(--accent)" }} />
            <h3 className="text-base font-extrabold m-0">
              How Numbers Become &ldquo;Share of Voice %&rdquo; (Like Mario Kart Points!)
            </h3>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed m-0" style={{ color: "var(--text-muted)" }}>
            Being recommended <strong>1st</strong> matters way more than being 4th. So each spot on{" "}
            <code>{activePodium.code}</code> gets medal points:{" "}
            <strong>🥇 1st = 100 pts</strong>, <strong>🥈 2nd = 66 pts</strong>,{" "}
            <strong>🥉 3rd = 45 pts</strong>, <strong>4th = 31 pts</strong>. Review sites (like G2) are tracked separately so they don&apos;t steal points from real brands.
          </p>

          <div className="mt-4 space-y-2.5">
            {scoreboard.slice(0, 5).map((item, idx) => {
              const isHighlighted = item.num === selectedPlayer.num;
              return (
                <div
                  key={item.num}
                  onClick={() => setHighlightedNum(item.num)}
                  className="rounded-xl border px-3.5 py-2.5 cursor-pointer transition-all"
                  style={{
                    backgroundColor: isHighlighted ? "var(--accent-soft)" : "var(--bg-elevated)",
                    borderColor: isHighlighted ? "var(--accent)" : "var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold flex items-center gap-2">
                      <span className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                        #{idx + 1}
                      </span>
                      <span style={{ color: "var(--text-primary)" }}>{item.name}</span>
                      <span
                        className="rounded px-1.5 py-0.5 font-mono text-[10px]"
                        style={{ backgroundColor: "var(--bg-surface)", color: "var(--accent)" }}
                      >
                        Jersey #{item.num}
                      </span>
                    </span>
                    <span className="font-mono font-extrabold" style={{ color: "var(--accent)" }}>
                      {item.pts} pts → {item.pct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full overflow-hidden" style={{ backgroundColor: "var(--bg-surface)" }}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, item.pct * 2)}%`,
                        backgroundColor: isHighlighted ? "var(--accent)" : "var(--text-muted)",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </SurfaceCard>

        {/* Proof That It Matches Real Long Chats! */}
        <SurfaceCard className="lg:col-span-6 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={18} style={{ color: "var(--success)" }} />
                <h3 className="text-base font-extrabold m-0">
                  Does the Shortcut Give the Same Answer as Real Chats?
                </h3>
              </div>
              <StatusBadge tone="success">94% – 99% Match</StatusBadge>
            </div>

            <p className="mt-1.5 text-xs leading-relaxed m-0" style={{ color: "var(--text-muted)" }}>
              We didn&apos;t guess — we tested it! We ran <strong>360 real, full-length chats</strong> across ChatGPT (<code>gpt-6.2-sol</code>) and Google Gemini 4 (<code>carbon</code> &amp; <code>hydrogen</code>) and compared the winners against our 6-line shortcut:
            </p>

            <div className="mt-4 space-y-3">
              {[
                {
                  title: "💳 Stripe (Payments & Fintech)",
                  realPct: 31.4,
                  trickPct: 31.6,
                  match: "98.7% identical market share",
                },
                {
                  title: "💻 HubSpot (B2B Software)",
                  realPct: 25.3,
                  trickPct: 23.4,
                  match: "99.1% identical market share",
                },
                {
                  title: "🧴 Sephora (Beauty Shopping)",
                  realPct: 8.4,
                  trickPct: 9.2,
                  match: "94.0% identical market share",
                },
              ].map((row) => (
                <div
                  key={row.title}
                  className="rounded-xl border p-3"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold">{row.title}</span>
                    <span className="text-[11px] font-semibold" style={{ color: "var(--success)" }}>
                      {row.match}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-3 text-xs">
                    <div
                      className="rounded-lg px-3 py-1.5 flex items-center justify-between"
                      style={{ backgroundColor: "var(--bg-surface)" }}
                    >
                      <span style={{ color: "var(--text-muted)" }}>120 Long Chats:</span>
                      <strong className="font-mono">{row.realPct}%</strong>
                    </div>
                    <div
                      className="rounded-lg px-3 py-1.5 flex items-center justify-between border"
                      style={{
                        backgroundColor: "var(--accent-soft)",
                        borderColor: "var(--accent)",
                      }}
                    >
                      <span style={{ color: "var(--accent)" }}>6-Line Trick:</span>
                      <strong className="font-mono" style={{ color: "var(--accent)" }}>
                        {row.trickPct}%
                      </strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            className="mt-4 rounded-xl border px-3.5 py-2.5 text-xs flex items-center justify-between"
            style={{
              backgroundColor: "var(--bg-elevated)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <span style={{ color: "var(--text-secondary)" }}>
              <Coins size={13} className="inline mr-1.5" style={{ color: "var(--accent)" }} />
              <strong>360 Real Chats cost $21.24</strong> → <strong>90 Shortcut Calls cost $1.77</strong>
            </span>
            <button
              type="button"
              onClick={() => onNavigate("ground_truth")}
              className="font-bold cursor-pointer hover:underline whitespace-nowrap"
              style={{ color: "var(--accent)", background: "transparent", border: "none" }}
            >
              Read all 360 chats →
            </button>
          </div>
        </SurfaceCard>
      </div>

      {/* ===================================================================== */}
      {/* 3 BIG CLEAR NEXT-STEP DOORS                                           */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate("ground_truth")}
          className="rounded-2xl border p-5 text-left transition-all cursor-pointer group"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: "var(--success-soft)", color: "var(--success)" }}
            >
              <FlaskConical size={18} />
            </span>
            <ArrowRight size={16} style={{ color: "var(--text-muted)" }} />
          </div>
          <div className="mt-3 text-sm font-extrabold" style={{ color: "var(--text-primary)" }}>
            1. Inspect the 360 Real Chats Proof
          </div>
          <div className="mt-1 text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
            Open any keyword and compare the 4 real, unedited AI essays side-by-side with the 6-line shortcut.
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("overview")}
          className="rounded-2xl border p-5 text-left transition-all cursor-pointer group"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <LayoutDashboard size={18} />
            </span>
            <ArrowRight size={16} style={{ color: "var(--text-muted)" }} />
          </div>
          <div className="mt-3 text-sm font-extrabold" style={{ color: "var(--text-primary)" }}>
            2. Browse 3 × 100-Keyword Dashboards
          </div>
          <div className="mt-1 text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
            Explore pre-loaded 100-keyword leaderboards &amp; citation gaps for Sephora, HubSpot, and Stripe.
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("runner")}
          className="rounded-2xl border p-5 text-left transition-all cursor-pointer group"
          style={{
            backgroundColor: "var(--accent-soft)",
            borderColor: "var(--accent)",
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: "var(--accent)", color: "#ffffff" }}
            >
              <Zap size={18} />
            </span>
            <ArrowRight size={16} style={{ color: "var(--accent)" }} />
          </div>
          <div className="mt-3 text-sm font-extrabold" style={{ color: "var(--text-primary)" }}>
            3. Test up to 1,000 Keywords Live (BYOK)
          </div>
          <div className="mt-1 text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Paste your own OpenAI or Gemini key in browser RAM (never stored on any server) and test your own brand.
          </div>
        </button>
      </div>
    </div>
  );
}
