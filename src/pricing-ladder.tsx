import * as React from "react";
import { cn } from "./lib/utils";
import { GROUP } from "./recipes";
import { formatCatalogPrice } from "./plan-catalog";
import { FoundersSpots } from "./founders-spots";
import type { CatalogPlan, PlanCatalog } from "./plan-catalog";

export interface PricingLadderProps {
  catalog: PlanCatalog;
  /** Plan to emphasise. Falls back to the other option when absent. */
  highlight?: "qkit" | "all_access";
  /** Show only these slugs; catalog order is kept. */
  slugs?: string[];
  /** Per-slug description overrides. */
  descriptions?: Partial<Record<string, React.ReactNode>>;
  /** Call-to-action rendered inside each plan card. */
  renderAction?: (plan: CatalogPlan) => React.ReactNode;
  /** Render the Event Pass section below the ladder. Default true. */
  showEventPass?: boolean;
  /** Rendered above the ladder (for example a pricing announcement). Nothing renders when omitted. */
  notice?: React.ReactNode;
  /**
   * Founders offer, shown as its own block below the plans while `spotsLeft`
   * is above zero. The plan cards keep their regular prices.
   */
  founders?: FoundersOffer;
  /**
   * Show the catalog's own Founders spots block on the Pro card. Ignored while
   * the legacy `founders` prop is supplied, so the offer never renders twice.
   * Default true.
   */
  showFounders?: boolean;
}

export interface FoundersOffer {
  spotsLeft: number;
  total: number;
  monthlyCents: number;
  annualCents: number;
}

const FREE_INCLUDES =
  "The whole order flow including order-ready alerts, 1 booth, 6 items, 3 option groups per item, and today and yesterday stats.";

const PRO_INCLUDES =
  "Unlimited items, extra booths, opening hours, auto stock limits, daily cup caps, labels, the TV queue screen, and 7, 30 and 90-day stats.";

function resolveHighlight(
  plans: CatalogPlan[],
  preferred: "qkit" | "all_access",
): string | null {
  const other = preferred === "qkit" ? "all_access" : "qkit";
  for (const slug of [preferred, other]) {
    if (plans.some((plan) => plan.slug === slug)) return slug;
  }
  return null;
}

export function PricingLadder({
  catalog,
  highlight = "qkit",
  slugs,
  descriptions,
  renderAction,
  showEventPass = true,
  notice,
  founders,
  showFounders = true,
}: PricingLadderProps) {
  const headingId = React.useId();
  const plans = slugs
    ? catalog.plans.filter((plan) => slugs.includes(plan.slug))
    : catalog.plans;
  const highlighted = resolveHighlight(plans, highlight);
  const pass = catalog.event_pass;

  return (
    <div className="space-y-8">
      {notice ? (
        <div
          role="note"
          className={cn(GROUP, "border-border bg-muted p-4 text-sm text-foreground")}
        >
          {notice}
        </div>
      ) : null}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]">
        {plans.map((plan) => {
          const isHighlighted = plan.slug === highlighted;
          const isFree = plan.monthly_cents === 0;
          const description =
            descriptions?.[plan.slug] ?? (isFree ? FREE_INCLUDES : PRO_INCLUDES);
          return (
            <li
              key={plan.slug}
              aria-current={isHighlighted ? "true" : undefined}
              className={cn(
                GROUP,
                "flex flex-col gap-3 p-5",
                isHighlighted
                  ? "border-2 border-primary"
                  : "border-border",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="min-w-0 break-words text-lg font-semibold">{plan.name}</h3>
                {isHighlighted ? (
                  <span className="shrink-0 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
                    Recommended
                  </span>
                ) : null}
              </div>
              <div>
                {isFree ? (
                  <p className="text-2xl font-bold">Free</p>
                ) : (
                  <>
                    <p className="text-2xl font-bold tabular-nums">
                      {formatCatalogPrice(plan.monthly_cents)}
                      <span className="text-sm font-normal text-muted-foreground">
                        {" a month"}
                      </span>
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {`or ${formatCatalogPrice(plan.annual_cents)} a year`}
                    </p>
                  </>
                )}
              </div>
              {description ? (
                <div className="text-sm text-muted-foreground">
                  {description}
                </div>
              ) : null}
              {showFounders && !founders && plan.slug === "qkit" ? (
                <FoundersSpots founders={catalog.founders} />
              ) : null}
              {renderAction ? (
                <div className="mt-auto pt-2">{renderAction(plan)}</div>
              ) : null}
            </li>
          );
        })}
      </ul>

      {founders && founders.spotsLeft > 0 ? (
        <section
          aria-label="Founders offer"
          className={cn(GROUP, "border-primary bg-muted p-5 text-foreground")}
        >
          <h3 className="text-lg font-semibold">
            {`Founders: ${founders.spotsLeft} of ${founders.total} spots left`}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {`Pro at ${formatCatalogPrice(founders.monthlyCents)}/mo or ${formatCatalogPrice(founders.annualCents)}/yr, locked in for as long as you stay subscribed.`}
          </p>
        </section>
      ) : null}

      {showEventPass ? (
        <section
          aria-labelledby={headingId}
          className={cn(GROUP, "border-border bg-muted p-5 text-foreground")}
        >
          <h3 id={headingId} className="text-lg font-semibold">
            Event Pass
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {`${formatCatalogPrice(pass.price_cents)} per event, up to ${pass.days} ${pass.days === 1 ? "day" : "days"} in a row, bought before the event`}
          </p>
        </section>
      ) : null}
    </div>
  );
}
