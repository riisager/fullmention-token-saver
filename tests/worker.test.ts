import { describe, expect, it } from "vitest";
import workerApp from "../src/worker/index.ts";

describe("Stateless Zero-Storage BYOK Cloudflare Worker Routes", () => {
  it("reports zero-storage-stateless-byok architecture on GET /api/health", async () => {
    const resp = await workerApp.request("/api/health");
    expect(resp.status).toBe(200);
    const body = (await resp.json()) as { keyStorage: string; architecture: string };
    expect(body.keyStorage).toBe("none");
    expect(body.architecture).toBe("zero-storage-stateless-byok");
  });

  it("computes accurate batch token & cost estimates on POST /api/estimate", async () => {
    const resp = await workerApp.request("/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        keywordCount: 100,
        channels: ["chatgpt_app", "gemini_app", "ai_overviews"],
      }),
    });
    expect(resp.status).toBe(200);
    const data = (await resp.json()) as {
      estimate: { totalApiCalls: number; totalSimulatedBuyerPrompts: number };
    };
    expect(data.estimate.totalApiCalls).toBe(300);
    expect(data.estimate.totalSimulatedBuyerPrompts).toBe(1200);
  });

  it("rejects POST /api/probe with 400 on missing required parameters and 401 when BYOK header is absent", async () => {
    const invalidResp = await workerApp.request("/api/probe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keyword: "" }),
    });
    expect(invalidResp.status).toBe(400);

    const missingKeyResp = await workerApp.request("/api/probe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        keyword: "online payment gateway",
        channelId: "chatgpt_app",
        brandName: "Stripe",
        targetDomain: "stripe.com",
      }),
    });
    expect(missingKeyResp.status).toBe(401);
  });

  it("validates POST /api/full-chat inputs (400) and requires ephemeral BYOK header (401)", async () => {
    const invalidResp = await workerApp.request("/api/full-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keyword: "" }),
    });
    expect(invalidResp.status).toBe(400);

    const missingKeyResp = await workerApp.request("/api/full-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        keyword: "enterprise recurring billing platform",
        channelId: "gemini_app",
        intent: "SOFTWARE_DIGITAL",
        angle: "A3",
      }),
    });
    expect(missingKeyResp.status).toBe(401);
  });
});
