/**
 * Shared Frontend UI Constants & Display Metadata.
 */

import type { BenchmarkPresetId } from "../benchmarks/index.ts";
import type { ChannelId, ProviderId } from "../core/index.ts";

export type DatasetId = BenchmarkPresetId | "custom_live";

export type TabId =
  | "explainer"
  | "overview"
  | "ground_truth"
  | "matrix"
  | "runner"
  | "architecture";

export type BadgeTone = "accent" | "success" | "warning" | "danger" | "neutral";

export const CHANNEL_UI: Record<
  ChannelId,
  { label: string; model: string; tone: "success" | "accent" | "neutral"; provider: ProviderId }
> = {
  chatgpt_app: {
    label: "ChatGPT App",
    model: "gpt-6.2-sol",
    tone: "success",
    provider: "openai",
  },
  gemini_app: {
    label: "Gemini App",
    model: "gemini-4-carbon",
    tone: "accent",
    provider: "gemini",
  },
  ai_overviews: {
    label: "AI Overviews",
    model: "gemini-4-hydrogen",
    tone: "neutral",
    provider: "gemini",
  },
};

export const ROLE_UI: Record<string, { label: string; tone: BadgeTone }> = {
  B: { label: "Brand / SaaS", tone: "accent" },
  P: { label: "Retailer / Provider", tone: "success" },
  M: { label: "Portal / Marketplace", tone: "warning" },
  S: { label: "Authority Source", tone: "neutral" },
};

export const ANGLE_LABELS: Record<string, string> = {
  A1: "A1 · Mainstream Best-Overall",
  A2: "A2 · Best Value / Startup / Budget",
  A3: "A3 · Enterprise / Specialist Quality",
  A4: "A4 · Ready-to-Buy / Where to Purchase",
};
