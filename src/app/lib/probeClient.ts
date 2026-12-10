/**
 * Browser HTTP Client Helpers for the Stateless Zero-Storage BYOK Worker (`/api/*`).
 *
 * Forwards ephemeral API keys strictly via `X-OpenAI-Key` / `X-Gemini-Key` headers.
 */

import {
  CHANNELS,
  type BuyerAngleId,
  type ChannelId,
  type FullChatDeepDive,
  type IntentType,
  type ProbeResultRow,
} from "../../core/index.ts";

export function buildEphemeralKeyHeaders(
  openaiKey: string,
  geminiKey: string
): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (openaiKey.trim()) headers["X-OpenAI-Key"] = openaiKey.trim();
  if (geminiKey.trim()) headers["X-Gemini-Key"] = geminiKey.trim();
  return headers;
}

export async function verifyProviderKeyRequest(
  provider: "openai" | "gemini",
  openaiKey: string,
  geminiKey: string
): Promise<{ ok: boolean; error?: string }> {
  const resp = await fetch("/api/verify-key", {
    method: "POST",
    headers: buildEphemeralKeyHeaders(openaiKey, geminiKey),
    body: JSON.stringify({ provider }),
  });
  const data = (await resp.json()) as { ok?: boolean; error?: string };
  return { ok: Boolean(resp.ok && data.ok), error: data.error };
}

export function createFailedProbeRow(
  keyword: string,
  cluster: string,
  channelId: ChannelId,
  errorMsg: string
): ProbeResultRow {
  return {
    id: `${channelId}:${keyword.toLowerCase()}`,
    keyword,
    cluster,
    channel: channelId,
    model: CHANNELS[channelId].model,
    status: "failed",
    intent: "UNKNOWN",
    rawText: "",
    angles: {},
    entities: [],
    fanoutQueries: [],
    citedSources: [],
    targetCommercialSov: 0,
    targetAuthoritySov: 0,
    aggregatorSov: 0,
    inputTokens: 0,
    cachedTokens: 0,
    outputTokens: 0,
    thoughtTokens: 0,
    searchCalls: 0,
    costUsd: 0,
    latencyMs: 0,
    errorMsg,
  };
}

export async function executeProbeWithRetry(opts: {
  keyword: string;
  cluster: string;
  channelId: ChannelId;
  brandName: string;
  targetDomain: string;
  ownedAliases: string[];
  country: string;
  language: string;
  isGeminiSearchFree: boolean;
  openaiKey: string;
  geminiKey: string;
  signal: AbortSignal;
}): Promise<ProbeResultRow | null> {
  const headers = buildEphemeralKeyHeaders(opts.openaiKey, opts.geminiKey);
  let attempt = 0;

  while (attempt < 3 && !opts.signal.aborted) {
    attempt++;
    try {
      const resp = await fetch("/api/probe", {
        method: "POST",
        headers,
        body: JSON.stringify({
          keyword: opts.keyword,
          cluster: opts.cluster,
          channelId: opts.channelId,
          brandName: opts.brandName,
          targetDomain: opts.targetDomain,
          ownedAliases: opts.ownedAliases,
          country: opts.country,
          language: opts.language,
          isGeminiSearchFree: opts.isGeminiSearchFree,
        }),
        signal: opts.signal,
      });

      const payload = (await resp.json()) as { row?: ProbeResultRow };
      if (resp.status === 429 && attempt < 3) {
        await new Promise((r) => setTimeout(r, 1500 * attempt));
        continue;
      }
      return payload.row ?? null;
    } catch (err) {
      if (opts.signal.aborted) return null;
      if (attempt >= 3) {
        return createFailedProbeRow(
          opts.keyword,
          opts.cluster,
          opts.channelId,
          err instanceof Error ? err.message : "Network error"
        );
      }
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }

  return null;
}

export async function executeFullChatRequest(opts: {
  keyword: string;
  channelId: ChannelId;
  intent: IntentType;
  angle: BuyerAngleId;
  country: string;
  language: string;
  openaiKey: string;
  geminiKey: string;
}): Promise<{ deepDive?: FullChatDeepDive; error?: string }> {
  const resp = await fetch("/api/full-chat", {
    method: "POST",
    headers: buildEphemeralKeyHeaders(opts.openaiKey, opts.geminiKey),
    body: JSON.stringify({
      keyword: opts.keyword,
      channelId: opts.channelId,
      intent: opts.intent,
      angle: opts.angle,
      country: opts.country,
      language: opts.language,
      isGeminiSearchFree: true,
    }),
  });
  const payload = (await resp.json()) as { deepDive?: FullChatDeepDive; error?: string };
  if (!resp.ok || !payload.deepDive) {
    return { error: payload.error ?? "Full-chat deep dive failed." };
  }
  return { deepDive: payload.deepDive };
}
