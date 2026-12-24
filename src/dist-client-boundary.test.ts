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

// Runs against the built output, so it only means something after `pnpm build`.
// Locally it skips without a build; in CI a missing build is a failure so the
// guard can never pass by not running.
const built = existsSync(join(DIST, "timestamp.js"));

// Server-safe modules: a "use client" anywhere in their import graph would turn
// their plain functions into client references for Server Components.
const SERVER_SAFE_ENTRIES = [
  "tier-label.js",
  "plan-catalog.js",
  "contracts.js",
  "money.js",
  "time.js",
  "auth-error-message.js",
  "legal.js",
  "pricing-ladder.js",
  "festive-calendar.js",
];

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

it("has a built dist when running in CI", () => {
  if (process.env.CI) expect(built).toBe(true);
});

describe.skipIf(!built)("built dist client boundaries", () => {
  it.each(SERVER_SAFE_ENTRIES)("%s never reaches a use client module", (entry) => {
    const clientModules = reachable(entry).filter((n) =>
      DIRECTIVE.test(readFileSync(join(DIST, n), "utf8")),
    );
    expect(clientModules).toEqual([]);
  });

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
