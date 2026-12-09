/**
 * Interactive 3-Industry Walkthrough Examples for the "Explain It Like I'm 10" Visual Guide.
 */

export interface InteractiveGuideExample {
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

export const VISUAL_GUIDE_EXAMPLES: InteractiveGuideExample[] = [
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
