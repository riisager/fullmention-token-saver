import { describe, expect, it } from "vitest";
import { aggregateProbeResults } from "../src/core/index.ts";
import {
  formatBenchmarkCsv,
  parseKeywordInput,
  resolveCliOptions,
  runCliScan,
} from "../src/cli/scan.ts";

describe("Native TypeScript CLI Batch Scanner", () => {
  it("parses inline keyword lists and resolves --preset dry-run options cleanly", async () => {
    const parsed = parseKeywordInput("online payment gateway | Payments, usage billing api | SaaS");
    expect(parsed).toEqual([
      { keyword: "online payment gateway", cluster: "Payments" },
      { keyword: "usage billing api", cluster: "SaaS" },
    ]);

    const opts = resolveCliOptions(["--preset", "fintech_stripe", "--dry-run"], {});
    expect(opts).not.toBeNull();
    expect(opts?.brandName).toBe("Stripe");
    expect(opts?.keywords.length).toBe(100);
    expect(opts?.dryRun).toBe(true);

    const dryResult = await runCliScan(opts!);
    expect(dryResult).toBeNull();
  });

  it("formats CSV export headers matching the Web UI schema", () => {
    const emptyAgg = aggregateProbeResults([], "stripe.com");
    const csv = formatBenchmarkCsv(emptyAgg);
    expect(csv).toContain("keyword,cluster,channel,model,intent,target_commercial_sov_pct");
  });
});
