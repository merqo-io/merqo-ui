import { describe, it, expect } from "vitest";
import { LEGAL_VERSIONS } from "./version";

describe("LEGAL_VERSIONS", () => {
  it("covers terms, privacy and pilot", () => {
    expect(Object.keys(LEGAL_VERSIONS).sort()).toEqual(["pilot", "privacy", "terms"]);
  });

  it("uses real YYYY-MM-DD dates", () => {
    for (const version of Object.values(LEGAL_VERSIONS)) {
      expect(version).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(`${version}T00:00:00Z`).toISOString().slice(0, 10)).toBe(version);
    }
  });
});
