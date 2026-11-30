import * as React from "react";
import { cn } from "./lib/utils";
import type { CatalogFounders } from "./plan-catalog";

export interface FoundersSpotsProps {
  founders: CatalogFounders | null | undefined;
  className?: string;
}

const dateFormat = new Intl.DateTimeFormat("en-SG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Singapore",
});

function closingLine(founders: CatalogFounders): string {
  const closes = founders.closes_at ? new Date(founders.closes_at) : null;
  if (closes && !Number.isNaN(closes.getTime())) {
    return `Ends ${dateFormat.format(closes)} or when spots run out`;
  }
  return `For the first ${founders.cap} vendors`;
}

/**
 * Remaining Founders spots, shown beside (never inside) a plan price. It
 * deliberately omits the founder price: the catalog price stays the only one.
 * Renders nothing unless the offer is open with spots left.
 */
export function FoundersSpots({ founders, className }: FoundersSpotsProps) {
  if (!founders || !founders.open || founders.spots_left <= 0) return null;
  return (
    <div
      role="note"
      aria-label="Founders offer"
      className={cn(
        "rounded-md border border-primary bg-muted p-3 text-sm text-foreground",
        className,
      )}
    >
      <p className="font-semibold">Founders offer</p>
      <p className="tabular-nums">
        {`${founders.spots_left} of ${founders.cap} spots left`}
      </p>
      <p className="text-muted-foreground">{closingLine(founders)}</p>
    </div>
  );
}
