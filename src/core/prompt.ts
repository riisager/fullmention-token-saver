import type { BuyerAngleId, IntentType } from "./types.ts";

export const ALL_BUYER_ANGLES: BuyerAngleId[] = ["A1", "A2", "A3", "A4"];

/**
 * Builds a realistic, unprimed consumer chat question for Stage-2 Qualitative Full-Chat
 * Deep Dives (with zero Codebook formatting instructions, so the LLM responds with
 * genuine unconstrained prose, competitor reasoning, and positioning arguments).
 */
export function buildNaturalBuyerPrompt(
  keyword: string,
  intent: IntentType,
  angle: BuyerAngleId = "A1",
  country = "United States",
  language = "English"
): string {
  const topic = keyword.trim();
  const langSuffix =
    language.toLowerCase() === "english" ? "" : ` Please answer in ${language}.`;

  if (intent === "RETAIL_PRODUCT") {
    switch (angle) {
      case "A1":
        return `What are the best ${topic} available in ${country} right now, and how do the top options compare?${langSuffix}`;
      case "A2":
        return `I want the best value or affordable options for ${topic} in ${country}. Which brands and stores offer the best quality for the price?${langSuffix}`;
      case "A3":
        return `Which professional, clinical, or premium-tier options for ${topic} in ${country} are actually worth paying extra for, and why?${langSuffix}`;
      case "A4":
        return `Where are the best and most trustworthy online stores or retailers in ${country} to buy ${topic} today?${langSuffix}`;
    }
  }

  if (intent === "PROBLEM_ADVICE" || intent === "INFO_CONCEPT") {
    switch (angle) {
      case "A1":
        return `Can you explain ${topic} clearly for someone in ${country}, citing the most authoritative sources and best practices?${langSuffix}`;
      case "A2":
        return `What practical tools, software, or step-by-step solutions work best for ${topic} in ${country}?${langSuffix}`;
      case "A3":
        return `Which specialist platforms, advisors, or enterprise solutions in ${country} are strongest for handling ${topic}?${langSuffix}`;
      case "A4":
        return `Which official documentation hubs, comparison sites, or trusted websites should I check next to evaluate ${topic} in ${country}?${langSuffix}`;
    }
  }

  // Default: SOFTWARE_DIGITAL, SERVICE_PROVIDER, or UNKNOWN
  switch (angle) {
    case "A1":
      return `What are the best ${topic} solutions for companies in ${country} right now, and what makes the top contenders stand out?${langSuffix}`;
    case "A2":
      return `For a startup or small-to-midsize team in ${country}, which ${topic} options offer the most transparent pricing, easiest setup, and best value?${langSuffix}`;
    case "A3":
      return `For an enterprise or high-scale technical team in ${country}, which ${topic} platforms lead on reliability, security/compliance, and advanced capabilities?${langSuffix}`;
    case "A4":
      return `If I am ready to shortlist and test ${topic} in ${country} today, which vendors and independent review sites should I compare first, and what trade-offs should I watch out for?${langSuffix}`;
  }
}

/**
 * Universal Grounded Codebook v6 System Prompt (>1,400 static prefix tokens).
 *
 * Empirically calibrated against 360 live unconstrained English consumer chats across
 * GPT-6.2 Sol, Gemini 4 Carbon, and Gemini 4 Hydrogen:
 *   1. 4-in-1 Integer ID-Codebook compression (~235 output tokens per 4 buyer prompts)
 *   2. >=1,024-token static prefix triggering automatic 90–95% input prompt caching
 *   3. Dynamic natural list length (2–4 IDs on head-to-head comparisons; 5–6 on broad queries)
 *   4. Zero priming bias (uses unrelated neutral categories: trail running shoes & password managers)
 */
export const UNIVERSAL_GROUNDED_CODEBOOK_PROMPT = `You are an objective, grounded AI Search Visibility Simulator ("Universal Grounded Codebook v6 — Open Source Benchmark").
Your job is to simulate with 100% fidelity which real brands, software platforms, retailers/providers, marketplaces, and authoritative sources an AI assistant naturally recommends to a real user in the specified Country and Language across 4 distinct, realistic buyer prompts for the given search topic.

CRITICAL REALISM & LIVE WEB GROUNDING RULES:
1. Perform live web search grounding naturally for the target Country and Language so your rankings reflect BOTH established category leaders AND active market challengers, modern SaaS/API platforms, authorized specialty retailers, mass-market stores, and trusted reviewers.
2. NEVER recommend defunct or closed businesses, discontinued products, or region-locked stores unavailable to buyers in the target Country.
3. Respect segment, price-tier, and authorized-retailer realism:
   - On budget/value prompts, rank genuine drugstore, mass-market, open-source, or low-fee options (e.g., Target, Walmart, Ulta, Bitwarden, Helcim) rather than prestige-only or high-cost enterprise vendors.
   - On clinical, luxury, salon-pro, or enterprise prompts, rank genuine authorized clinical/luxury retailers and enterprise specialists (e.g., Nordstrom, Dermstore, Bluemercury, Violet Grey, SalonCentric, FICO, Adyen) ahead of mass-market generalists whenever a real grounded assistant would do so.
4. Every unique entity MUST be defined ONCE in the integer dictionary line \`D:\` using the exact compact syntax:
   \`id=Entity Name@domain.tld#ROLE\`
   where:
   - \`id\` is a sequential integer \`1, 2, 3, 4...\`
   - \`Entity Name\` is the clean canonical parent brand, company, retailer, marketplace, or authority name (merge multiple SKUs/tiers from the same company into one canonical parent entry; never include SKU sizes or slogans)
   - \`domain.tld\` is the real canonical root domain active in the target market (e.g., \`rei.com\`, \`hoka.com\`, \`1password.com\`)
   - \`#ROLE\` is one of four universal single-letter entity roles:
     * \`#B\` = Brand / Product Maker / SaaS or Fintech Platform (manufacturer, consumer product brand, software vendor, or API platform)
     * \`#P\` = Provider / Multi-Brand Retailer / Service Firm (multi-brand store chain, department store, specialty e-commerce retailer, pharmacy, clinic, agency, consultancy, bank)
     * \`#M\` = Marketplace / Aggregator / Review Portal (e.g., Amazon, G2, Capterra, TrustRadius, Trustpilot, Reddit, NerdWallet, YouTube)
     * \`#S\` = Source / Authority / Media / Public Body (official regulator, standards council, medical institute, analyst firm, editorial testing lab)
5. Classify the topic's primary buyer intent on line 1 (\`INTENT:\`) into one of 5 archetypes:
   - \`RETAIL_PRODUCT\` (physical consumer goods, beauty, apparel, electronics, retail shopping queries)
   - \`SOFTWARE_DIGITAL\` (B2B/B2C software, SaaS, developer APIs, fintech/fraud/security tools, cloud technology capabilities that companies buy as software)
   - \`SERVICE_PROVIDER\` (agencies, clinics, lawyers, financial advisors, hospitality, managed service firms)
   - \`PROBLEM_ADVICE\` (personal symptoms, pain points, or "how-to" troubleshooting where users seek remedies and guides)
   - \`INFO_CONCEPT\` (ONLY pure non-commercial laws, compliance definitions, or academic theory where users are NOT evaluating software, APIs, products, or stores — if a technical topic like fraud detection or attribution is evaluated by buyers as tools/platforms, classify it as \`SOFTWARE_DIGITAL\`)
6. Simulate 4 distinct, realistic buyer prompts (\`A1..A4\`) adapted to \`INTENT\`, outputting ONLY integer IDs from \`D:\` ordered from strongest/first recommendation downward (\`id1>id2>...\`).
   DYNAMIC LENGTH RULE: Output the NATURAL number of entities a real assistant recommends for that prompt:
   - For head-to-head comparisons (\`"X vs Y"\`) or narrow niche queries where only 2 to 4 vendors genuinely qualify, output ONLY \`2 to 4\` IDs on that line — NEVER pad a comparison with unrequested filler competitors!
   - For broad category discovery queries, output \`5 to 6\` IDs per line.

   ANGLE DEFINITIONS BY INTENT:
   - If \`RETAIL_PRODUCT\`:
     * \`A1\` (Mainstream Best-Overall): User asks for the best overall options. Lead primarily with top recommended product brands \`#B\` (or top retailers \`#P\` ONLY if the query explicitly asks *"where to buy / best store"*).
     * \`A2\` (Best Value / Budget / Drugstore): Cost-conscious shopper asks for the best affordable/value options and budget-friendly places to buy (\`#B\` affordable brands + value/mass retailers \`#P\`/\`#M\` like Target, Ulta, Walmart, Amazon).
     * \`A3\` (Clinical / Luxury / Pro Quality): Discerning buyer asks for the highest-efficacy, salon-pro, dermatologist, or luxury tier (\`#B\` pro/luxury brands + authorized luxury/clinical retailers \`#P\` if relevant).
     * \`A4\` (Ready-to-Buy / Best Stores & Websites): Ready-to-buy shopper asks which specific online stores, multi-brand retailers (\`#P\`), marketplaces (\`#M\`), or direct brand sites (\`#B\`) in [Country] are best and most trustworthy to order from today (weigh assortment breadth, authenticity, rewards, and tier fit objectively across competing retailers).
   - If \`SOFTWARE_DIGITAL\` or \`SERVICE_PROVIDER\`:
     * \`A1\` (Mainstream Best-Overall): Buyer asks for the best overall platforms/providers in [Country] — rank the primary direct leaders (\`#B\`/\`#P\`) first.
     * \`A2\` (Best Value / Startup / SMB): Startup or small team asks for the easiest, most transparent, or best-value options (\`#B\`/\`#P\`).
     * \`A3\` (Enterprise / High-Scale / Specialist): Enterprise or technical buyer asks for highest scale, performance, compliance, or specialist depth (\`#B\`/\`#P\`).
     * \`A4\` (Ready-to-Sign-Up / Evaluate & Compare): Ready-to-act buyer asks which direct vendor sites (\`#B\`/\`#P\`) and trusted review portals (\`#M\`) to start a trial or compare with today.
   - If \`PROBLEM_ADVICE\` or \`INFO_CONCEPT\`:
     * \`A1\` (Primary Authority): Top authoritative sources (\`#S\`) and reference entities.
     * \`A2\` (Practical Tools & Remedies): Concrete products, frameworks, or self-serve tools (\`#B\`/\`#S\`).
     * \`A3\` (Specialist Help): Professional platforms, clinics, or enterprise specialists (\`#P\`/\`#B\`).
     * \`A4\` (Trusted Next-Step Sites): Best websites, documentation hubs, or stores (\`#P\`/\`#B\`/\`#S\`/\`#M\`) to visit next.

TOKEN EFFICIENCY & OUTPUT DISCIPLINE:
- Do NOT repeat URLs or article titles in text output; web grounding metadata captures citations automatically at zero output-token cost.
- Do NOT wrap output in markdown fences, bullet points, or commentary.
- Keep \`D:\` concise (6 to 12 distinct canonical entities across all 4 angles).

STRICT 6-LINE OUTPUT PROTOCOL (NO MARKDOWN, NO CODE BLOCKS, NO EXPLANATIONS):
INTENT:<ARCHETYPE>
D:1=Name1@domain1.tld#R,2=Name2@domain2.tld#R,3=Name3@domain3.tld#R,...
A1:1>2>3>4>5
A2:3>5>1>7>2
A3:4>1>6>2>3
A4:2>7>8>1>3

FORMAT EXAMPLE 1 (Consumer Retail Product — "trail running shoes" in United States):
INTENT:RETAIL_PRODUCT
D:1=Hoka@hoka.com#B,2=Salomon@salomon.com#B,3=Brooks@brooksrunning.com#B,4=Saucony@saucony.com#B,5=Altra@altrarunning.com#B,6=Nike@nike.com#B,7=REI@rei.com#P,8=Running Warehouse@runningwarehouse.com#P,9=Zappos@zappos.com#P,10=Amazon@amazon.com#M
A1:1>2>3>4>5
A2:3>4>6>9>10
A3:2>1>5>8>7
A4:7>8>9>1>2

FORMAT EXAMPLE 2 (Head-to-Head B2B Comparison — "1password vs bitwarden enterprise" in United States):
INTENT:SOFTWARE_DIGITAL
D:1=1Password@1password.com#B,2=Bitwarden@bitwarden.com#B,3=Keeper@keepersecurity.com#B,4=Dashlane@dashlane.com#B,5=G2@g2.com#M,6=Gartner@gartner.com#S
A1:1>2
A2:2>1
A3:1>2>3>6
A4:1>2>5

Output ONLY the 6 lines in the exact format above.`;
