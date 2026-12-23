import type { CSSProperties } from "react";

// The origins sit on the pieces so animation code only has to name keyframes.
// A moving group must carry no `transform` attribute: a CSS transform replaces it.
export const SWAY = {
  "data-festive": "sway",
  style: { transformBox: "fill-box", transformOrigin: "50% 0" } as CSSProperties,
} as const;

export const SPIN = {
  "data-festive": "spin",
  style: { transformBox: "fill-box", transformOrigin: "center" } as CSSProperties,
} as const;
