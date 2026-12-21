"use client";

import * as React from "react";

// Long enough to read as a count, short enough that a vendor is never waiting
// on a number. Eased out with the same curve family as the CSS motion tokens.
const COUNT_UP_MS = 500;

const NUMBER_RE = /-?\d[\d,]*(?:\.\d+)?/;

export interface Countable {
  n: number;
  format: (n: number) => string;
}

/**
 * Splits a formatted string such as "$1,234.50" into its number and a
 * formatter that rebuilds the same shape. Returns null when the string has no
 * number or when rebuilding it would not reproduce the input (other locales'
 * separators, abbreviations), so a count never lands on a different string
 * than the one the caller passed.
 */
export function parseCountable(text: string): Countable | null {
  const match = NUMBER_RE.exec(text);
  if (!match) return null;
  const raw = match[0];
  const n = Number.parseFloat(raw.replaceAll(",", ""));
  const decimals = raw.includes(".") ? raw.length - raw.indexOf(".") - 1 : 0;
  const grouped = raw.includes(",");
  const prefix = text.slice(0, match.index);
  const suffix = text.slice(match.index + raw.length);
  if (/^[.,]\d/.test(suffix)) return null;
  const format = (value: number) =>
    prefix +
    value.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping: grouped,
    }) +
    suffix;
  return format(n) === text ? { n, format } : null;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * Renders `value`, and when it changes to another number counts from the
 * number currently on screen to the new one. Frames are aria-hidden and the
 * final text is always present for assistive tech, so a screen reader never
 * hears intermediate numbers.
 */
export function CountUp({ value }: { value: string }) {
  const [text, setText] = React.useState<string | null>(null);
  // The number currently on screen, so a change mid-count retargets from where
  // the display is rather than from the previous target.
  const shownN = React.useRef<number | null>(parseCountable(value)?.n ?? null);
  const lastValue = React.useRef(value);

  React.useLayoutEffect(() => {
    if (lastValue.current === value) return;
    lastValue.current = value;
    const to = parseCountable(value);
    const from = shownN.current;
    shownN.current = to ? to.n : null;
    if (!to || from === null || from === to.n || prefersReducedMotion()) {
      setText(null);
      return;
    }
    const startedAt = performance.now();
    let id = 0;
    setText(to.format(from));
    function tick(time: number) {
      const t = Math.max(0, Math.min(1, (time - startedAt) / COUNT_UP_MS));
      if (t >= 1) {
        shownN.current = to!.n;
        setText(null);
        return;
      }
      const n = from! + (to!.n - from!) * easeOut(t);
      shownN.current = n;
      setText(to!.format(n));
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [value]);

  if (text === null) return <>{value}</>;
  return (
    <>
      <span aria-hidden="true">{text}</span>
      <span className="sr-only">{value}</span>
    </>
  );
}
