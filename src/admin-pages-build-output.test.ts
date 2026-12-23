import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const built = (name: string) => readFileSync(path.resolve("dist", `${name}.js`), "utf8");

describe("admin page templates build output", () => {
  it.each([
    "admin-vendor-list",
    "admin-vendor-page",
    "admin-activity-page",
    "admin-page-skeletons",
    "admin-list-params",
    "admin-audit-entry",
  ])("keeps %s usable from a Server Component", (name) => {
    expect(built(name)).not.toMatch(/^["']use client["']/);
  });

  it("imports the search field across its client boundary", () => {
    expect(built("admin-vendor-list")).toContain('from "./search-field.js"');
  });
});
