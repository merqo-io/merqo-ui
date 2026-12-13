import { describe, it, expect } from "vitest";
import { TYPE } from "./typography";

describe("TYPE", () => {
  it("defines every role", () => {
    expect(Object.keys(TYPE).sort()).toEqual(
      ["blockTitle", "body", "caption", "cardTitle", "display", "label", "pageTitle", "statValue"].sort(),
    );
  });

  it("uses rem-based text classes only", () => {
    for (const classes of Object.values(TYPE)) {
      expect(classes).not.toMatch(/\[\d/);
      expect(classes).toMatch(/text-(xs|sm|base|lg|xl|2xl|3xl)/);
    }
  });

  it("keeps the body role at 14px-equivalent and labels medium weight", () => {
    expect(TYPE.body).toBe("text-sm");
    expect(TYPE.label).toContain("font-medium");
  });
});
