import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// A ring below full strength, or a 3px one, is under 3:1 against the page in
// most kit themes.
const WEAK_RING =
  /ring-ring\/|ring-\[3px\]|ring-3\b|(?:focus-visible|aria-invalid|has-\[:focus-visible\]):ring-[a-z-]+\/\d/;

const root = join(process.cwd(), "src");
const sources = readdirSync(root, { recursive: true, encoding: "utf8" }).filter(
  (file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file),
);

describe("focus ring", () => {
  it("finds the sources to scan", () => {
    expect(sources.length).toBeGreaterThan(50);
  });

  it("is never half strength or 3px wide", () => {
    const offenders = sources.filter((file) => WEAK_RING.test(readFileSync(join(root, file), "utf8")));
    expect(offenders).toEqual([]);
  });
});
