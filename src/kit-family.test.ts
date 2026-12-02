import { describe, it, expect } from "vitest";
import { KIT_FAMILY, getSwitchKits, kitDisplayName } from "./kit-family";

describe("KIT_FAMILY", () => {
  it("lists all five kits with a slug/name/url", () => {
    expect(KIT_FAMILY.map((k) => k.slug).sort()).toEqual([
      "loopkit",
      "paykit",
      "printkit",
      "qkit",
      "stockkit",
    ]);
    expect(KIT_FAMILY.map((k) => k.name).sort()).toEqual([
      "LoopKit",
      "PayKit",
      "PrintKit",
      "QKit",
      "StockKit",
    ]);
    for (const kit of KIT_FAMILY) {
      expect(kit.url).toMatch(/^https:\/\/[a-z]+\.merqo\.io$/);
    }
  });
});

describe("getSwitchKits", () => {
  it("returns the other four kits, excluding the current one", () => {
    const result = getSwitchKits("qkit");
    expect(result).toHaveLength(4);
    expect(result.map((k) => k.label).sort()).toEqual([
      "LoopKit",
      "PayKit",
      "PrintKit",
      "StockKit",
    ]);
    expect(result.every((k) => k.href.startsWith("https://"))).toBe(true);
  });

  it("does not list printkit to itself", () => {
    expect(getSwitchKits("printkit").map((k) => k.label)).not.toContain("PrintKit");
  });

  it("fails open to the full family for an unrecognized slug", () => {
    expect(getSwitchKits("shopkit")).toHaveLength(5);
  });
});

describe("kitDisplayName", () => {
  it.each([
    ["qkit", "QKit"],
    ["paykit", "PayKit"],
    ["printkit", "PrintKit"],
    ["loopkit", "LoopKit"],
    ["stockkit", "StockKit"],
  ])("maps the %s slug to %s", (slug, name) => {
    expect(kitDisplayName(slug)).toBe(name);
  });

  it("is case-insensitive and ignores surrounding whitespace", () => {
    expect(kitDisplayName("QKIT")).toBe("QKit");
    expect(kitDisplayName("Paykit")).toBe("PayKit");
    expect(kitDisplayName(" stockkit ")).toBe("StockKit");
  });

  it("passes anything else through unchanged", () => {
    expect(kitDisplayName("merqo")).toBe("merqo");
    expect(kitDisplayName("Home")).toBe("Home");
    expect(kitDisplayName("")).toBe("");
  });
});
