import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

const DIST = resolve(__dirname, "../dist");
const HOOK =
  /\b(?:React\.)?use(?:State|Effect|LayoutEffect|Reducer|Ref|Callback|Memo|Context|Transition|DeferredValue|SyncExternalStore|Id)\b/;
const DIRECTIVE = /^\s*(["'])use client\1/;

// Runs against the built output, so it only means something after `pnpm build`
// (CI builds before testing).
const built = existsSync(join(DIST, "timestamp.js"));

function reachable(entry: string): string[] {
  const seen = new Set<string>();
  const walk = (name: string): void => {
    if (seen.has(name)) return;
    seen.add(name);
    const source = readFileSync(join(DIST, name), "utf8");
    for (const m of source.matchAll(/from\s+"\.\/([^"]+\.js)"|import\s+"\.\/([^"]+\.js)"/g)) {
      walk(m[1] ?? m[2] ?? "");
    }
  };
  walk(entry);
  return [...seen];
}

describe.skipIf(!built)("built dist client boundaries", () => {
  it("every shared chunk that uses React hooks carries use client", () => {
    const offenders = readdirSync(DIST)
      .filter((n) => /^chunk-.*\.js$/.test(n))
      .filter((n) => {
        const src = readFileSync(join(DIST, n), "utf8");
        return HOOK.test(src) && !DIRECTIVE.test(src);
      });
    expect(offenders).toEqual([]);
  });

  it("the server timestamp entry never reaches hook code outside a client module", () => {
    const offenders = reachable("timestamp.js").filter((n) => {
      const src = readFileSync(join(DIST, n), "utf8");
      return HOOK.test(src) && !DIRECTIVE.test(src);
    });
    expect(offenders).toEqual([]);
  });

  it("the server timestamp entry renders with renderToString", async () => {
    const mod = (await import(pathToFileURL(join(DIST, "timestamp.js")).href)) as {
      Timestamp: (props: { value: string }) => React.ReactElement;
    };
    const html = renderToString(createElement(mod.Timestamp, { value: "2026-01-02T03:04:05Z" }));
    expect(html).toContain("2026");
  });
});
