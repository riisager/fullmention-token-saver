import { describe, expect, it } from "vitest";
import {
  cleanDomain,
  isTargetEntityMatch,
  makeCanonicalKey,
  parseUniversalCodebookResponse,
} from "../src/core/index.ts";

describe("Core ID-Codebook Parser & Share-of-Voice Math", () => {
  it("normalizes URLs and domains while deduplicating canonical entity keys", () => {
    expect(cleanDomain("https://www.Stripe.com/payments?ref=ai")).toBe("stripe.com");
    expect(makeCanonicalKey("HubSpot CRM", "https://www.hubspot.com/products/crm")).toBe(
      "hubspot.com"
    );
    expect(makeCanonicalKey("HubSpot CRM", "")).toBe("hubspot-crm");
    expect(
      isTargetEntityMatch(
        {
          name: "Marketing Hub",
          domain: "app.hubspot.com",
          canonicalKey: "app.hubspot.com",
        },
        "hubspot.com",
        "HubSpot",
        ["Marketing Hub"]
      )
    ).toBe(true);
  });

  it("decodes 6-line ID-Codebook output into Commercial (#B+#P), Authority (#S) & Portal (#M) SoV", () => {
    const sample = [
      "INTENT:SOFTWARE_DIGITAL",
      "D:1=HubSpot@hubspot.com#B,2=Salesforce@salesforce.com#B,3=Pipedrive@pipedrive.com#B,4=G2@g2.com#M,5=Gartner@gartner.com#S,6=Zoho CRM@zoho.com#B",
      "A1:1>2>3>6>4>5",
      "A2:3>1>6>4>2>5",
      "A3:2>1>5>3>4>6",
      "A4:1>4>2>3>6>5",
    ].join("\n");

    const parsed = parseUniversalCodebookResponse(sample, "hubspot.com", "HubSpot", [
      "Marketing Hub",
    ]);

    expect(parsed.intent).toBe("SOFTWARE_DIGITAL");
    expect(parsed.codebook.length).toBe(6);
    expect(Object.keys(parsed.angles)).toEqual(["A1", "A2", "A3", "A4"]);
    expect(parsed.targetCommercialSov).toBeGreaterThan(30);
    expect(parsed.aggregatorSov).toBeGreaterThan(0);
    expect(parsed.entities[0]?.isTarget).toBe(true);
  });

  it("gracefully supports inline fallback rankings if an LLM omits integer pointers", () => {
    const inlineFallback = [
      "INTENT:RETAIL_PRODUCT",
      "A1:Sephora@sephora.com#P>Ulta Beauty@ulta.com#P>Allure@allure.com#S",
      "A2:Ulta Beauty@ulta.com#P>Sephora@sephora.com#P",
    ].join("\n");

    const parsed = parseUniversalCodebookResponse(inlineFallback, "sephora.com", "Sephora");
    expect(parsed.intent).toBe("RETAIL_PRODUCT");
    expect(parsed.targetCommercialSov).toBeGreaterThan(45);
  });
});
