import * as palette from "./palette";

// Shares of `--foreground` mixed into `--background`. Mixing towards the
// foreground darkens a light page and lightens a dark one without a `dark:`
// rule, and `color-mix` is whole in every supported browser.
const LIGHTEST = 7;
const DARKEST = 28;

// Darker artwork takes more of the foreground, so neighbouring shapes stay apart.
export function toneShare(hex: string): number {
  const full = hex.length === 4 ? hex.replace(/[^#]/g, "$&$&") : hex;
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(full.slice(at, at + 2), 16) / 255) as [number, number, number];
  const luminance = 0.3 * r + 0.59 * g + 0.11 * b;
  return Math.round((LIGHTEST + (1 - luminance) * (DARKEST - LIGHTEST)) * 10) / 10;
}

// CSS outranks the SVG paint attributes, so the artwork itself stays as drawn
// and the strip and ornament, which share its shapes, keep their colours.
export const TONE_CSS = Object.values(palette)
  .flatMap((colour) => {
    const tone = `color-mix(in oklab,var(--foreground) ${toneShare(colour)}%,var(--background))`;
    return ["fill", "stroke"].map((paint) => `[data-festive-tone] [${paint}="${colour}"]{${paint}:${tone}}`);
  })
  .join("");
