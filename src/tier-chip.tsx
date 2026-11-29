import * as React from "react";

import { tierLabel } from "./tier-label";
import { cn } from "./lib/utils";

export interface TierChipProps {
  /** Raw plan value ("free", "pro", "qkit", "paid") or a display label. */
  tier: string;
  className?: string;
}

// Free reads as a quiet muted chip and any paid tier is filled so a full plan
// is legible at a glance.
function toneFor(tier: string): string {
  if (tier.toLowerCase() === "free") {
    return "bg-muted text-muted-foreground ring-border";
  }
  return "bg-secondary text-secondary-foreground ring-secondary";
}

/**
 * The small plan badge a kit passes to `AccountMenu`'s (or `DashboardNav`'s)
 * `tierBadge` slot. The label comes from `tierLabel`, so it always matches
 * the "Plan · X" menu item.
 */
export function TierChip({
  tier,
  className,
}: TierChipProps): React.ReactElement {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        toneFor(tier),
        className,
      )}
    >
      {tierLabel(tier)}
    </span>
  );
}
