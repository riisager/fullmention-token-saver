/**
 * FullMention Token-Saver — 100% Stateless Zero-Storage BYOK Cloudflare Worker.
 *
 * Security & Privacy Architecture:
 * - Zero database bindings (no D1, no KV, no R2, no Queues), zero cookies, zero accounts.
 * - Ephemeral BYOK keys sent via `X-OpenAI-Key` / `X-Gemini-Key` HTTP headers exist ONLY
 *   in the isolate's request scope to forward the grounded LLM call and are NEVER logged,
 *   cached, or persisted anywhere.
 */

import { Hono } from "hono";
import {
  ALL_BUYER_ANGLES,
  CHANNELS,
  estimateScanCost,
  type BuyerAngleId,
  type ChannelId,
  type IntentType,
  type ProbeResultRow,
} from "../core/index.ts";
import { executeChannelProbe, executeFullChatProbe } from "./providers.ts";

interface OptionalLocalEnv {
  OPENAI_API_KEY?: string;
  GEMINI_API_KEY?: string;
}

const app = new Hono<{ Bindings: Env & OptionalLocalEnv }>();

app.get("/api/health", (c) => {
  return c.json({
    ok: true,
    architecture: "zero-storage-stateless-byok",
    keyStorage: "none",
    localFallbackConfigured: {
      openai: Boolean(c.env?.OPENAI_API_KEY?.trim()),
      gemini: Boolean(c.env?.GEMINI_API_KEY?.trim()),
    },
  });
});

app.post("/api/estimate", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    keywordCount?: number;
    channels?: ChannelId[];
    geminiFreeRemaining?: number;
  };
  const count = Math.max(1, Math.min(10000, Number(body.keywordCount ?? 100)));
  const channels = (body.channels ?? ["chatgpt_app", "gemini_app", "ai_overviews"]).filter(
    (ch): ch is ChannelId => ch in CHANNELS
  );
  return c.json({
    estimate: estimateScanCost(count, channels, body.geminiFreeRemaining ?? 5000),
  });
});

app.post("/api/verify-key", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as { provider?: "openai" | "gemini" };

  if (body.provider === "openai") {
    const key = (c.req.header("X-OpenAI-Key") || c.env?.OPENAI_API_KEY || "").trim();
    if (!key) return c.json({ ok: false, error: "Missing X-OpenAI-Key header." }, 400);
    const resp = await fetch("https://api.openai.com/v1/models", {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(15000),
    });
    if (!resp.ok) {
      return c.json({ ok: false, error: `OpenAI key rejected (HTTP ${resp.status}).` }, 401);
    }
    return c.json({ ok: true, provider: "openai", model: CHANNELS.chatgpt_app.model });
  }

  if (body.provider === "gemini") {
    const key = (c.req.header("X-Gemini-Key") || c.env?.GEMINI_API_KEY || "").trim();
    if (!key) return c.json({ ok: false, error: "Missing X-Gemini-Key header." }, 400);
    const resp = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=5", {
      headers: { "x-goog-api-key": key },
      signal: AbortSignal.timeout(15000),
    });
    if (!resp.ok) {
      return c.json({ ok: false, error: `Gemini key rejected (HTTP ${resp.status}).` }, 401);
    }
    return c.json({
      ok: true,
      provider: "gemini",
      models: [CHANNELS.gemini_app.model, CHANNELS.ai_overviews.model],
    });
  }

  return c.json({ ok: false, error: "Unsupported provider." }, 400);
});

app.post("/api/probe", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    keyword?: string;
    cluster?: string;
    channelId?: ChannelId;
    brandName?: string;
    targetDomain?: string;
    ownedAliases?: string[];
    country?: string;
    language?: string;
    isGeminiSearchFree?: boolean;
  };

  const keyword = (body.keyword ?? "").trim().slice(0, 180);
  const channelId = body.channelId;
  const brandName = (body.brandName ?? "").trim().slice(0, 120);
  const targetDomain = (body.targetDomain ?? "").trim().slice(0, 120);

  if (!keyword || !channelId || !(channelId in CHANNELS) || !brandName || !targetDomain) {
    return c.json(
      { error: "keyword, channelId, brandName, and targetDomain are required." },
      400
    );
  }

  const spec = CHANNELS[channelId];
  const apiKey =
    spec.provider === "openai"
      ? (c.req.header("X-OpenAI-Key") || c.env?.OPENAI_API_KEY || "").trim()
      : (c.req.header("X-Gemini-Key") || c.env?.GEMINI_API_KEY || "").trim();

  if (!apiKey) {
    return c.json(
      {
        error: `Missing ${
          spec.provider === "openai" ? "OpenAI" : "Google Gemini"
        } API key in browser memory.`,
      },
      401
    );
  }

  const id = `${channelId}:${keyword.toLowerCase()}`;
  const cluster = (body.cluster ?? "custom").trim() || "custom";

  try {
    const out = await executeChannelProbe({
      keyword,
      country: (body.country ?? "United States").trim() || "United States",
      language: (body.language ?? "English").trim() || "English",
      channelId,
      apiKey,
      targetDomain,
      brandName,
      ownedAliases: Array.isArray(body.ownedAliases) ? body.ownedAliases.slice(0, 15) : [],
      isGeminiSearchFree: body.isGeminiSearchFree ?? true,
    });

    const row: ProbeResultRow = {
      id,
      keyword,
      cluster,
      channel: channelId,
      model: spec.model,
      status: "completed",
      intent: out.parsed.intent,
      rawText: out.rawText,
      angles: out.parsed.angles,
      entities: out.parsed.entities,
      fanoutQueries: out.fanoutQueries,
      citedSources: out.citedSources,
      targetCommercialSov: out.parsed.targetCommercialSov,
      targetAuthoritySov: out.parsed.targetAuthoritySov,
      aggregatorSov: out.parsed.aggregatorSov,
      inputTokens: out.inputTokens,
      cachedTokens: out.cachedTokens,
      outputTokens: out.outputTokens,
      thoughtTokens: out.thoughtTokens,
      searchCalls: out.searchCalls,
      costUsd: out.costUsd,
      latencyMs: out.latencyMs,
    };

    return c.json({ row });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Probe execution failed.";
    const failedRow: ProbeResultRow = {
      id,
      keyword,
      cluster,
      channel: channelId,
      model: spec.model,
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
      errorMsg: message,
    };
    return c.json({ row: failedRow, error: message }, 502);
  }
});

app.post("/api/full-chat", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    keyword?: string;
    channelId?: ChannelId;
    intent?: IntentType;
    angle?: BuyerAngleId;
    country?: string;
    language?: string;
    isGeminiSearchFree?: boolean;
  };

  const keyword = (body.keyword ?? "").trim().slice(0, 180);
  const channelId = body.channelId;
  const angle: BuyerAngleId =
    body.angle && ALL_BUYER_ANGLES.includes(body.angle) ? body.angle : "A1";

  if (!keyword || !channelId || !(channelId in CHANNELS)) {
    return c.json({ error: "keyword and valid channelId are required." }, 400);
  }

  const spec = CHANNELS[channelId];
  const apiKey =
    spec.provider === "openai"
      ? (c.req.header("X-OpenAI-Key") || c.env?.OPENAI_API_KEY || "").trim()
      : (c.req.header("X-Gemini-Key") || c.env?.GEMINI_API_KEY || "").trim();

  if (!apiKey) {
    return c.json(
      {
        error: `Missing ${
          spec.provider === "openai" ? "OpenAI" : "Google Gemini"
        } API key in browser memory.`,
      },
      401
    );
  }

  try {
    const deepDive = await executeFullChatProbe({
      keyword,
      channelId,
      intent: body.intent ?? "SOFTWARE_DIGITAL",
      angle,
      country: (body.country ?? "United States").trim() || "United States",
      language: (body.language ?? "English").trim() || "English",
      apiKey,
      isGeminiSearchFree: body.isGeminiSearchFree ?? true,
    });
    return c.json({ deepDive });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Full-chat deep dive failed.";
    return c.json({ error: message }, 502);
  }
});

export default app;
