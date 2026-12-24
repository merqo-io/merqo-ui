import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const dist = path.resolve(__dirname, "../dist");
const built = existsSync(path.join(dist, "admin-shell.js"));

// The shell takes a `LinkComponent` function, so a Server Component must be
// able to render it: only the scrolling strip may be a client module.
describe.skipIf(!built)("AdminShell build output", () => {
  it("imports the client tab strip instead of becoming one", () => {
    const shell = readFileSync(path.join(dist, "admin-shell.js"), "utf-8");
    const strip = readFileSync(path.join(dist, "admin-tab-strip.js"), "utf-8");
    expect(shell).not.toMatch(/use client/);
    expect(strip).toMatch(/^\s*(["'])use client\1/);
    expect(shell).toMatch(/from\s*"\.\/admin-tab-strip\.js"/);
  });
});
