import { describe, expect, it } from "vitest";
import {
  ENTITLEMENT_TIERS,
  ENTITLEMENT_TIER_LABELS,
  entitlementTierSchema,
} from "./entitlement";
import * as contracts from "./vendor-activity";

describe("entitlement contract", () => {
  it("accepts exactly the wire tiers", () => {
    for (const tier of ["free", "qkit", "paid"]) {
      expect(entitlementTierSchema.parse(tier)).toBe(tier);
    }
    expect(entitlementTierSchema.safeParse("pro").success).toBe(false);
    expect(entitlementTierSchema.safeParse("").success).toBe(false);
    expect(ENTITLEMENT_TIERS).toEqual(["free", "qkit", "paid"]);
  });

  it("normalises the legacy starter tier to qkit", () => {
    expect(entitlementTierSchema.parse("starter")).toBe("qkit");
  });

  it("labels every tier, with qkit and paid both Pro", () => {
    expect(ENTITLEMENT_TIER_LABELS).toEqual({
      free: "Free",
      qkit: "Pro",
      paid: "Pro",
    });
  });

  it("is re-exported from the contracts entry module", () => {
    expect(contracts.entitlementTierSchema).toBe(entitlementTierSchema);
  });
});
