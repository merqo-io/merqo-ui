import * as React from "react";
import { cn } from "./lib/utils";
import { FaqRows } from "./faq-rows";
import type { FaqRow } from "./faq-rows";

export interface ComparisonRow {
  feature: string;
  free: string;
  pro: string;
}

export const DEFAULT_COMPARISON_ROWS: readonly ComparisonRow[] = [
  { feature: "Order flow and order-ready alerts", free: "Included", pro: "Included" },
  { feature: "Booths", free: "1", pro: "Extra booths" },
  { feature: "Items", free: "6", pro: "Unlimited" },
  { feature: "Option groups per item", free: "3", pro: "Unlimited" },
  { feature: "Stats", free: "Today and yesterday", pro: "7, 30 and 90 days" },
  { feature: "Opening hours and auto stock limits", free: "Not included", pro: "Included" },
  { feature: "Daily cup caps and labels", free: "Not included", pro: "Included" },
  { feature: "TV queue screen", free: "Not included", pro: "Included" },
];

export interface PlanComparisonTableProps {
  rows?: readonly ComparisonRow[];
  className?: string;
}

export function PlanComparisonTable({
  rows = DEFAULT_COMPARISON_ROWS,
  className,
}: PlanComparisonTableProps) {
  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Free compared with Pro</caption>
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className="py-2 pr-4 font-semibold">
              Feature
            </th>
            <th scope="col" className="px-4 py-2 font-semibold">
              Free
            </th>
            <th scope="col" className="py-2 pl-4 font-semibold">
              Pro
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.feature} className="border-b border-border">
              <th scope="row" className="py-2 pr-4 font-normal">
                {row.feature}
              </th>
              <td className="px-4 py-2 text-muted-foreground">{row.free}</td>
              <td className="py-2 pl-4">{row.pro}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const DEFAULT_PAYWALL_FAQ: readonly FaqRow[] = [
  {
    q: "What happens when the trial ends?",
    a: "You stay on Free and your data is kept. Pro features pause until you subscribe.",
  },
  {
    q: "Do I need a card for the trial?",
    a: "No. The 30-day Pro trial needs no card.",
  },
  {
    q: "Can I cancel?",
    a: "Yes. Pro stays until the end of the period you paid for. If you are refunded, Pro ends straight away.",
  },
  {
    q: "Monthly or yearly?",
    a: "Yearly gives you 2 months free compared with paying monthly.",
  },
  {
    q: "What is the Founders price?",
    a: "A lower Pro price for the first vendors, locked in while you stay subscribed. Spots are limited.",
  },
];

export interface PaywallFaqProps {
  rows?: readonly FaqRow[];
  title?: React.ReactNode;
}

export function PaywallFaq({ rows = DEFAULT_PAYWALL_FAQ, title = "Questions" }: PaywallFaqProps) {
  return (
    <section className="space-y-3">
      <h3 className="text-lg font-semibold">{title}</h3>
      <FaqRows rows={rows} />
    </section>
  );
}
