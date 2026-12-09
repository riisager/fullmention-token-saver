/**
 * Universal Grounded ID-Codebook Parser & Calibrated Share of Voice Calculator.
 *
 * Decodes the 6-line ultra-compact protocol (~150 output tokens for 4 simulated buyer prompts!):
 *   INTENT:<RETAIL_PRODUCT|SOFTWARE_DIGITAL|SERVICE_PROVIDER|PROBLEM_ADVICE|INFO_CONCEPT>
 *   D:1=Name@domain.tld#ROLE,2=Name2@domain2.tld#ROLE,...
 *   A1:1>3>2>5>4>6
 *   A2:4>1>2>6>3>5
 *   A3:2>7>1>3>5>4
 *   A4:1>2>8>3>4>7
 */

export type IntentType =
  | "RETAIL_PRODUCT"
  | "SOFTWARE_DIGITAL"
  | "SERVICE_PROVIDER"
  | "PROBLEM_ADVICE"
  | "INFO_CONCEPT"
  | "UNKNOWN";

export type EntityRole = "B" | "P" | "M" | "S";

export interface CodebookEntity {
  id: string;
  name: string;
  domain: string;
  canonicalKey: string;
  role: EntityRole;
}

export interface ScoredEntity {
  canonicalKey: string;
  name: string;
  domain: string;
  role: EntityRole;
  rawScore: number;
  overallSov: number;
  roleGroupSov: number;
  angleAppearances: number;
  bestRank: number;
  isTarget: boolean;
}

export interface ParsedCodebookOutput {
  intent: IntentType;
  codebook: CodebookEntity[];
  angles: Record<string, string[]>;
  entities: ScoredEntity[];
  targetCommercialSov: number;
  targetAuthoritySov: number;
  aggregatorSov: number;
}

// Empirically calibrated rank decay weights (Rank 1..8) from 360-chat English + 200-chat Danish Ground-Truth calibration
export const RANK_DECAY = [1.0, 0.66, 0.45, 0.31, 0.21, 0.14, 0.1, 0.07];

const CANONICAL_DOMAIN_ALIASES: Record<string, string> = {
  "tarte.com": "tartecosmetics.com",
  "lamer.com": "cremedelamer.com",
  "lorealparis.com": "lorealparisusa.com",
  "k18hairpro.com": "k18hair.com",
  "epreshair.com": "epres.com",
  "laroche-posay.us": "laroche-posay.com",
  "kerastase-usa.com": "kerastase.com",
  "freshdesk.com": "freshworks.com",
  "marketo.com": "adobe.com",
  "business.adobe.com": "adobe.com",
  "braintree.com": "braintreepayments.com",
  "square.com": "squareup.com",
  "jpmorganchase.com": "jpmorgan.com",
  "orb.so": "withorb.com",
};

const VALID_INTENTS = new Set<IntentType>([
  "RETAIL_PRODUCT",
  "SOFTWARE_DIGITAL",
  "SERVICE_PROVIDER",
  "PROBLEM_ADVICE",
  "INFO_CONCEPT",
]);

export function cleanDomain(rawDomain: string): string {
  if (!rawDomain) return "";
  let d = rawDomain.trim().toLowerCase();
  d = d.replace(/^https?:\/\//, "");
  d = d.split("/")[0]?.split("?")[0]?.split("#")[0] ?? "";
  d = d.replace(/^www\./, "");
  // Strip regional/storefront subdomain prefixes when followed by root domain.tld
  const subParts = d.split(".");
  if (
    subParts.length >= 3 &&
    ["us", "uk", "eu", "en", "shop", "store", "app"].includes(subParts[0]!)
  ) {
    d = subParts.slice(1).join(".");
  }
  d = d.replace(/[^a-z0-9.-]+$/g, "");
  if (!d.includes(".")) return "";
  return CANONICAL_DOMAIN_ALIASES[d] ?? d;
}

export function makeCanonicalKey(name: string, domain: string): string {
  const dom = cleanDomain(domain);
  const sharedHosts = new Set([
    "youtube.com",
    "facebook.com",
    "instagram.com",
    "linkedin.com",
    "github.com",
    "reddit.com",
  ]);
  if (dom && !sharedHosts.has(dom)) {
    return dom;
  }
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "");
}

export function isTargetEntityMatch(
  entity: { name: string; domain: string; canonicalKey: string },
  targetDomain: string,
  brandName: string,
  ownedAliases: string[]
): boolean {
  const cleanTargetDom = cleanDomain(targetDomain);
  const entDom = cleanDomain(entity.domain);

  if (cleanTargetDom && entDom) {
    if (entDom === cleanTargetDom || entDom.endsWith(`.${cleanTargetDom}`)) {
      return true;
    }
    const targetRoot = cleanTargetDom.split(".")[0] ?? "";
    const entRoot = entDom.split(".")[0] ?? "";
    if (targetRoot.length >= 5 && targetRoot === entRoot) {
      return true;
    }
  }

  const entNameLow = entity.name.trim().toLowerCase();
  const candidates = [brandName, ...ownedAliases]
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length >= 2);

  for (const cand of candidates) {
    if (entNameLow === cand || entNameLow.startsWith(`${cand} `) || entNameLow.includes(cand)) {
      return true;
    }
  }
  return false;
}

function parseSingleCodebookEntry(rawPair: string): CodebookEntity | null {
  const eqIdx = rawPair.indexOf("=");
  if (eqIdx === -1) return null;
  const id = rawPair.slice(0, eqIdx).trim().replace(/^#/, "");
  let rhs = rawPair.slice(eqIdx + 1).trim();
  if (!id || !rhs) return null;

  let role: EntityRole = "B";
  const roleMatch = rhs.match(/#([BPMSbpms])\s*$/);
  if (roleMatch) {
    role = roleMatch[1]!.toUpperCase() as EntityRole;
    rhs = rhs.slice(0, roleMatch.index).trim();
  }

  let name = rhs;
  let domain = "";
  const atIdx = rhs.lastIndexOf("@");
  if (atIdx !== -1) {
    name = rhs.slice(0, atIdx).trim();
    domain = cleanDomain(rhs.slice(atIdx + 1));
  } else if (rhs.includes(".") && !rhs.includes(" ")) {
    domain = cleanDomain(rhs);
    name = domain.split(".")[0] ?? rhs;
  }

  name = name.replace(/^["'\s-]+|["'\s-]+$/g, "");
  if (!name) return null;

  return {
    id,
    name,
    domain,
    canonicalKey: makeCanonicalKey(name, domain),
    role,
  };
}

export function parseUniversalCodebookResponse(
  rawText: string,
  targetDomain: string,
  brandName: string,
  ownedAliases: string[] = []
): ParsedCodebookOutput {
  let intent: IntentType = "UNKNOWN";
  const idToEntity = new Map<string, CodebookEntity>();
  const canonicalEntities = new Map<string, CodebookEntity>();
  const angles: Record<string, string[]> = {};

  const lines = (rawText || "")
    .replace(/```[a-z]*\n?/gi, "")
    .replace(/```/g, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let autoIdCounter = 1000;

  for (const line of lines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const prefix = line.slice(0, colonIdx).trim().toUpperCase();
    const body = line.slice(colonIdx + 1).trim();

    if (prefix === "INTENT" || prefix === "I") {
      const candidate = body.toUpperCase().trim() as IntentType;
      if (VALID_INTENTS.has(candidate)) {
        intent = candidate;
      }
    } else if (prefix === "D" || prefix === "DICT") {
      const entries = body.split(/\s*[,;|]\s*(?=[0-9]+\s*=)/);
      for (const entry of entries) {
        const parsed = parseSingleCodebookEntry(entry);
        if (parsed) {
          idToEntity.set(parsed.id, parsed);
          if (!canonicalEntities.has(parsed.canonicalKey)) {
            canonicalEntities.set(parsed.canonicalKey, parsed);
          }
        }
      }
    } else if (/^A[1-5]/.test(prefix)) {
      const angleKey = prefix.slice(0, 2);
      const tokens = body.split(/\s*>\s*/).filter(Boolean);
      const resolvedKeys: string[] = [];

      for (const tok of tokens) {
        const cleanId = tok.trim().replace(/^#/, "");
        const mapped = idToEntity.get(cleanId);
        if (mapped) {
          if (!resolvedKeys.includes(mapped.canonicalKey)) {
            resolvedKeys.push(mapped.canonicalKey);
          }
        } else if (tok.includes("@") || tok.length > 2) {
          const fallbackId = String(++autoIdCounter);
          const inlineParsed = parseSingleCodebookEntry(`${fallbackId}=${tok}`);
          if (inlineParsed) {
            idToEntity.set(fallbackId, inlineParsed);
            if (!canonicalEntities.has(inlineParsed.canonicalKey)) {
              canonicalEntities.set(inlineParsed.canonicalKey, inlineParsed);
            }
            if (!resolvedKeys.includes(inlineParsed.canonicalKey)) {
              resolvedKeys.push(inlineParsed.canonicalKey);
            }
          }
        }
      }

      if (resolvedKeys.length > 0) {
        angles[angleKey] = resolvedKeys;
      }
    }
  }

  const rawScores = new Map<string, number>();
  const appearances = new Map<string, number>();
  const bestRanks = new Map<string, number>();

  const angleEntries = Object.values(angles);
  if (angleEntries.length > 0) {
    for (const keyList of angleEntries) {
      keyList.forEach((cKey, idx) => {
        const weight = RANK_DECAY[idx] ?? 0.05;
        rawScores.set(cKey, (rawScores.get(cKey) ?? 0) + weight);
        appearances.set(cKey, (appearances.get(cKey) ?? 0) + 1);
        const prevBest = bestRanks.get(cKey) ?? 999;
        if (idx + 1 < prevBest) bestRanks.set(cKey, idx + 1);
      });
    }
  } else {
    Array.from(canonicalEntities.keys()).forEach((cKey, idx) => {
      const weight = RANK_DECAY[idx] ?? 0.05;
      rawScores.set(cKey, weight);
      appearances.set(cKey, 1);
      bestRanks.set(cKey, idx + 1);
    });
  }

  let totalScore = 0;
  let commercialTotal = 0;
  let authorityTotal = 0;
  let aggregatorTotal = 0;

  for (const [cKey, sc] of rawScores.entries()) {
    const ent = canonicalEntities.get(cKey);
    if (!ent) continue;
    totalScore += sc;
    if (ent.role === "B" || ent.role === "P") commercialTotal += sc;
    else if (ent.role === "S") authorityTotal += sc;
    else if (ent.role === "M") aggregatorTotal += sc;
  }

  let targetCommercialRaw = 0;
  let targetAuthorityRaw = 0;

  const scored: ScoredEntity[] = [];
  for (const [cKey, sc] of rawScores.entries()) {
    const ent = canonicalEntities.get(cKey);
    if (!ent) continue;
    const isTarget = isTargetEntityMatch(ent, targetDomain, brandName, ownedAliases);
    if (isTarget) {
      if (ent.role === "B" || ent.role === "P") targetCommercialRaw += sc;
      if (ent.role === "S") targetAuthorityRaw += sc;
    }

    const groupDenom =
      ent.role === "B" || ent.role === "P"
        ? commercialTotal
        : ent.role === "S"
        ? authorityTotal
        : aggregatorTotal;

    scored.push({
      canonicalKey: cKey,
      name: ent.name,
      domain: ent.domain,
      role: ent.role,
      rawScore: Number(sc.toFixed(4)),
      overallSov: totalScore > 0 ? Number(((sc / totalScore) * 100).toFixed(2)) : 0,
      roleGroupSov: groupDenom > 0 ? Number(((sc / groupDenom) * 100).toFixed(2)) : 0,
      angleAppearances: appearances.get(cKey) ?? 0,
      bestRank: bestRanks.get(cKey) ?? 99,
      isTarget,
    });
  }

  scored.sort((a, b) => b.rawScore - a.rawScore);

  return {
    intent,
    codebook: Array.from(canonicalEntities.values()),
    angles,
    entities: scored,
    targetCommercialSov:
      commercialTotal > 0 ? Number(((targetCommercialRaw / commercialTotal) * 100).toFixed(2)) : 0,
    targetAuthoritySov:
      authorityTotal > 0 ? Number(((targetAuthorityRaw / authorityTotal) * 100).toFixed(2)) : 0,
    aggregatorSov:
      totalScore > 0 ? Number(((aggregatorTotal / totalScore) * 100).toFixed(2)) : 0,
  };
}
