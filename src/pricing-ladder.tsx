import * as React from "react";
import { cn } from "./lib/utils";
import { GROUP } from "./recipes";
import { formatCatalogPrice } from "./plan-catalog";
import { MONTHLY_ONLY, YEARLY_ONLY } from "./billing-period";
import { FoundersSpots } from "./founders-spots";
import { PlanComparisonTable, PaywallFaq } from "./paywall-sections";
import { Badge } from "./ui/badge";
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
   * Show the catalog's Founders spots block on the Pro card. Default true.
   */
  showFounders?: boolean;
  /** Monthly/yearly switch above the ladder, with the Founders price pair when the catalog has it. Default false. */
  showBillingToggle?: boolean;
  /** Outcome headline above the ladder. `true` renders the default line. Nothing renders when omitted. */
  headline?: React.ReactNode | true;
  /** Free vs Pro comparison table below the ladder. Default false. */
  showComparison?: boolean;
  /** Paywall FAQ below the ladder. Default false. */
  showFaq?: boolean;
}

const DEFAULT_HEADLINE = "Run busier events without the queue chaos";

const FREE_INCLUDES =
  "The whole order flow including order-ready alerts, 1 booth, 6 items, 3 option groups per item, and today and yesterday stats.";

const PRO_INCLUDES =
  "Unlimited items, extra booths, opening hours, auto stock limits, daily cup caps, labels, the TV queue screen, and 7, 30 and 90-day stats.";

function BillingToggle({ name }: { name: string }) {
  const option =
    "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-4 text-sm font-medium text-muted-foreground has-[:checked]:bg-primary has-[:checked]:text-primary-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-background";
  return (
    <fieldset className="flex w-fit gap-1 rounded-lg border border-border p-1">
      <legend className="sr-only">Billing period</legend>
      <label className={option}>
        <input type="radio" form="" name={name} value="monthly" defaultChecked className="sr-only" />
        Monthly
      </label>
      <label className={option}>
        <input type="radio" form="" name={name} value="yearly" className="sr-only" />
        Yearly
        <Badge variant="success">2 months free</Badge>
      </label>
    </fieldset>
  );
}

function PaidPrice({ plan, toggle }: { plan: CatalogPlan; toggle: boolean }) {
  const monthly = toggle ? MONTHLY_ONLY : undefined;
  return (
    <>
      <p className={cn("text-xl font-bold tabular-nums", monthly)}>
        {formatCatalogPrice(plan.monthly_cents)}
        <span className="text-sm font-normal text-muted-foreground">{" a month"}</span>
      </p>
      <p className={cn("text-sm text-muted-foreground", monthly)}>
        {`or ${formatCatalogPrice(plan.annual_cents)} a year`}
      </p>
      {toggle ? (
        <>
          <p className={cn("text-xl font-bold tabular-nums", YEARLY_ONLY)}>
            {formatCatalogPrice(plan.annual_cents)}
            <span className="text-sm font-normal text-muted-foreground">{" a year"}</span>
          </p>
          <p className={cn("text-sm text-muted-foreground", YEARLY_ONLY)}>
            {`or ${formatCatalogPrice(plan.monthly_cents)} a month`}
          </p>
        </>
      ) : null}
    </>
  );
}

function Headline({ value }: { value: PricingLadderProps["headline"] }) {
  if (!value) return null;
  return (
    <h2 className="text-balance text-2xl font-semibold tracking-tight">
      {value === true ? DEFAULT_HEADLINE : value}
    </h2>
  );
}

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
  showFounders = true,
  showBillingToggle = false,
  headline,
  showComparison = false,
  showFaq = false,
}: PricingLadderProps) {
  const headingId = React.useId();
  const plans = slugs
    ? catalog.plans.filter((plan) => slugs.includes(plan.slug))
    : catalog.plans;
  const highlighted = resolveHighlight(plans, highlight);
  const pass = catalog.event_pass;
  const withToggle = showBillingToggle && plans.some((plan) => plan.monthly_cents > 0);

  return (
    <div className="group/ladder space-y-8">
      <Headline value={headline} />

      {withToggle ? (
        <BillingToggle name={`${headingId}-billing`} />
      ) : null}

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
                  <p className="text-xl font-bold">Free</p>
                ) : (
                  <>
                    <PaidPrice plan={plan} toggle={withToggle} />
                  </>
                )}
              </div>
              {description ? (
                <div className="text-sm text-muted-foreground">
                  {description}
                </div>
              ) : null}
              {showFounders && plan.slug === "qkit" ? (
                <FoundersSpots
                  founders={catalog.founders}
                  billing={withToggle ? "toggle" : undefined}
                />
              ) : null}
              {renderAction ? (
                <div className="mt-auto pt-2">{renderAction(plan)}</div>
              ) : null}
            </li>
          );
        })}
      </ul>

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

      {showComparison ? <PlanComparisonTable /> : null}
      {showFaq ? <PaywallFaq /> : null}
    </div>
  );
}
