import { describe, it, expect } from "vitest";
import { SHARED_PIECES } from "./local-copies";

describe("SHARED_PIECES", () => {
  it("has unique ids", () => {
    const ids = SHARED_PIECES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has a compilable pattern and a replacement for every piece", () => {
    for (const piece of SHARED_PIECES) {
      expect(() => new RegExp(`(?:^|/)${piece.pattern}$`), piece.id).not.toThrow();
      expect(piece.replacement.length, piece.id).toBeGreaterThan(0);
    }
  });

  it("never lists both importNames and requiredImport on one piece", () => {
    for (const piece of SHARED_PIECES) {
      expect(Boolean(piece.importNames && piece.requiredImport), piece.id).toBe(false);
    }
  });

  it("matches the kit-local tier-label path but not a same-named module elsewhere", () => {
    const piece = SHARED_PIECES.find((p) => p.id === "tier-label")!;
    const re = new RegExp(`(?:^|/)${piece.pattern}$`);
    expect(re.test("@/lib/tier-label")).toBe(true);
    expect(re.test("vendor/tier-label")).toBe(false);
  });
});
