import * as React from "react";
import { cn } from "./lib/utils";
import { MONTHLY_ONLY, YEARLY_ONLY } from "./billing-period";
import { formatCatalogPrice } from "./plan-catalog";
import type { CatalogFounders } from "./plan-catalog";

export interface FoundersSpotsProps {
  founders: CatalogFounders | null | undefined;
  className?: string;
  /** Billing period whose Founders price to show; "toggle" only works inside PricingLadder (it relies on the ladder's switch). Omit to show spots only. */
  billing?: "monthly" | "yearly" | "toggle";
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
 * Remaining Founders spots, shown beside (never inside) a plan price. The
 * Founders price appears only when `billing` is set and the catalog carries it.
 * Renders nothing unless the offer is open with spots left.
 */
export function FoundersSpots({ founders, className, billing }: FoundersSpotsProps) {
  if (!founders || !founders.open || founders.spots_left <= 0) return null;
  const monthly = billing && billing !== "yearly" ? (founders.monthly_cents ?? null) : null;
  const annual = billing === "yearly" || billing === "toggle" ? (founders.annual_cents ?? null) : null;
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
      {monthly === null ? null : (
        <p className={cn("font-semibold tabular-nums", billing === "toggle" && MONTHLY_ONLY)}>
          {`${formatCatalogPrice(monthly)} a month`}
        </p>
      )}
      {annual === null ? null : (
        <p className={cn("font-semibold tabular-nums", billing === "toggle" && YEARLY_ONLY)}>
          {`${formatCatalogPrice(annual)} a year`}
        </p>
      )}
      <p className="tabular-nums">
        {`${founders.spots_left} of ${founders.cap} spots left`}
      </p>
      <p className="text-muted-foreground">{closingLine(founders)}</p>
    </div>
  );
}
