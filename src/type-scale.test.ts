import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { TYPE } from "./typography";

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

// brand-icon draws a monogram into a fixed-pixel icon image, not page text.
const PX_FONT_ALLOWLIST = new Set([join("src", "brand-icon.tsx")]);

// Any arbitrary text-[...] is a size unless it names a colour.
const ARBITRARY_TEXT_SIZE = /text-\[(?!color:)/;

function offending(pattern: RegExp, skip = new Set<string>()): string[] {
  return sources("src")
    .filter((f) => !skip.has(f))
    .flatMap((f) =>
      readFileSync(f, "utf8")
        .split("\n")
        .filter((l) => pattern.test(l))
        .map((l) => `${f}: ${l.trim()}`),
    );
}

describe("type scale guard", () => {
  it("has no arbitrary text sizes", () => {
    expect(offending(ARBITRARY_TEXT_SIZE)).toEqual([]);
  });

  it("flags px, var() and length: arbitrary sizes but not colours", () => {
    expect(ARBITRARY_TEXT_SIZE.test('"text-[13px]"')).toBe(true);
    expect(ARBITRARY_TEXT_SIZE.test('"text-[var(--x)]"')).toBe(true);
    expect(ARBITRARY_TEXT_SIZE.test('"text-[length:1rem]"')).toBe(true);
    expect(ARBITRARY_TEXT_SIZE.test('"text-[color:var(--x)]"')).toBe(false);
  });

  it("has no inline px or numeric fontSize", () => {
    expect(
      offending(/fontSize:\s*(\d|["'`][\d.]+px)|font-size:\s*[\d.]+px/, PX_FONT_ALLOWLIST),
    ).toEqual([]);
  });

  it("has no size below text-xs", () => {
    expect(offending(/text-(2xs|3xs|xxs)/)).toEqual([]);
  });
});

describe("TYPE", () => {
  it("maps each role to one rem-based preset", () => {
    expect(TYPE).toEqual({
      display: "text-2xl sm:text-3xl",
      pageTitle: "text-xl sm:text-2xl",
      cardTitle: "text-lg",
      statValue: "text-xl",
      blockTitle: "text-base",
      body: "text-sm",
      label: "text-sm font-medium",
      caption: "text-xs",
    });
  });
});
