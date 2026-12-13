import { describe, it, expect } from "vitest";
import { tierLabel } from "./tier-label";

describe("tierLabel", () => {
  it.each([
    ["free", "Free"],
    ["starter", "Pro"],
    ["pro", "Pro"],
    ["qkit", "Pro"],
    ["paid", "Pro"],
  ])("maps %s to %s", (tier, label) => {
    expect(tierLabel(tier)).toBe(label);
  });

  it("is case-insensitive for known tiers", () => {
    expect(tierLabel("FREE")).toBe("Free");
    expect(tierLabel("Starter")).toBe("Pro");
  });

  it("capitalises the first letter of an unknown tier", () => {
    expect(tierLabel("enterprise")).toBe("Enterprise");
    expect(tierLabel("Team")).toBe("Team");
  });

  it("returns an empty string for an empty tier", () => {
    expect(tierLabel("")).toBe("");
  });
});
