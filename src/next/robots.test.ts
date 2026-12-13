import { describe, it, expect } from "vitest";
import { buildRobots } from "./robots";

const open = { rules: { userAgent: "*", allow: "/" } };
const closed = { rules: { userAgent: "*", disallow: "/" } };

describe("buildRobots", () => {
  it("allows crawling on production", () => {
    expect(buildRobots({ vercelEnv: "production" })).toEqual(open);
  });

  it.each(["preview", "development", "", undefined])("blocks crawling for %j", (vercelEnv) => {
    expect(buildRobots({ vercelEnv })).toEqual(closed);
  });

  it("stays closed on production when indexable is false", () => {
    expect(buildRobots({ vercelEnv: "production", indexable: false })).toEqual(closed);
  });

  it("stays closed outside production even when indexable is true", () => {
    expect(buildRobots({ vercelEnv: "preview", indexable: true })).toEqual(closed);
  });
});
