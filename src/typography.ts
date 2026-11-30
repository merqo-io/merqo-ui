// One rem-only type scale, one size per role. Vendors resize text through the
// screen size adjuster, which sets the root font size; only rem-based classes
// follow it, so no px sizes are allowed anywhere in src.
export const TYPE = {
  display: "text-2xl sm:text-3xl",
  pageTitle: "text-xl sm:text-2xl",
  cardTitle: "text-lg",
  statValue: "text-xl",
  blockTitle: "text-base",
  body: "text-sm",
  label: "text-sm font-medium",
  caption: "text-xs",
} as const;

export type TypeRole = keyof typeof TYPE;
