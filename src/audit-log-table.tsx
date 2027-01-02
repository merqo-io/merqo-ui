import * as React from "react";
import type { AdminShellLinkProps } from "./admin-shell";
import { cn } from "./lib/utils";
import { formatDateTime } from "./time";
import { GROUP, LABEL, FOCUS_RING } from "./recipes";

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  target?: string | null;
  /** Makes `target` a link. */
  targetHref?: string;
  detail?: string | null;
  /** The reason staff gave, from the audit row's `detail.reason`. */
  reason?: string | null;
  /**
   * From `detail.outcome`. A high, severe or `strictAudit` action writes a "started" row and
   * then a "completed" or "failed" row.
   */
  outcome?: "started" | "completed" | "failed" | null;
  createdAt: string | Date;
}

export interface AuditLogTableProps {
  entries: AuditLogEntry[];
  /** Maps a raw action string (e.g. "set_vendor_plan") to a human label. Omit to render a humanised label ("Set vendor plan"). */
  formatAction?: (action: string) => string;
  emptyState?: React.ReactNode;
  /** Overrides the default rendering of `createdAt`, which is Singapore time ("7 Nov 2026, 1:30 am"). */
  dateFormatter?: (date: Date) => string;
  /** Heading of the target column. Defaults to "Target". */
  targetLabel?: string;
  /** Renders linked targets. `next/link` fits. Defaults to a plain anchor. */
  LinkComponent?: React.ComponentType<AdminShellLinkProps>;
}

function PlainLink(props: AdminShellLinkProps) {
  return <a {...props} />;
}

function humaniseAction(action: string) {
  const spaced = action.replace(/[_-]+/g, " ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

// A long address breaks after "@" or "." before it breaks inside a word.
function breakable(text: string) {
  if (!text.includes("@")) return text;
  return text.split(/(?<=[@.])/).map((part, index) => (
    <React.Fragment key={index}>
      {index > 0 && <wbr />}
      {part}
    </React.Fragment>
  ));
}

// Words first, so the state never rests on colour.
const OUTCOMES = { started: "Started", completed: "Completed", failed: "Failed" } as const;

function Outcome({ value }: { value: AuditLogEntry["outcome"] }) {
  // Rows come from a JSON column, so a value outside the type is possible.
  if (!value || !Object.hasOwn(OUTCOMES, value)) return null;
  return (
    <span
      data-slot="outcome"
      className={cn(
        "block text-xs font-semibold",
        value === "failed" ? "text-destructive" : "text-muted-foreground",
      )}
    >
      Outcome: {OUTCOMES[value]}
    </span>
  );
}

// The actor column is the wider one, because it holds email addresses.
// The frame alone sizes the columns and each line is a subgrid of it, so the
// header and every row share the same column starts whatever they hold. A
// browser without subgrid keeps each line's own four columns.
const COLUMNS = "sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)_auto] sm:gap-x-4";
// The gap is repeated because a row's own `gap-1` would replace the inherited one.
const LINE =
  "sm:col-span-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)_auto] sm:supports-[grid-template-columns:subgrid]:grid-cols-subgrid sm:gap-x-4";

function formatTimestamp(value: string | Date, dateFormatter?: (date: Date) => string) {
  const date = typeof value === "string" ? new Date(value) : value;
  if (dateFormatter) return dateFormatter(date);
  return formatDateTime(date);
}

export function AuditLogTable({ entries, formatAction, emptyState, dateFormatter, targetLabel = "Target", LinkComponent = PlainLink }: AuditLogTableProps) {
  if (entries.length === 0) {
    return (
      <div className={cn(GROUP, "border-border px-5 py-8 text-left text-sm text-muted-foreground")}>
        {emptyState ?? "No activity recorded yet."}
      </div>
    );
  }

  return (
    <div className={cn(GROUP, "overflow-hidden border-border", COLUMNS)}>
      <div
        className={cn(LABEL, "hidden px-5 py-3 text-xs sm:grid", LINE)}
      >
        <span>Action</span>
        <span>Actor</span>
        <span className="min-w-0 wrap-anywhere">{targetLabel}</span>
        <span className="text-right">When</span>
      </div>
      {entries.map((entry) => (
        <div
          key={entry.id}
          className={cn("flex flex-col gap-1 border-t border-border px-5 py-3 text-sm sm:grid sm:items-baseline", LINE)}
        >
          <span className="min-w-0 wrap-anywhere">
            {formatAction ? formatAction(entry.action) : humaniseAction(entry.action)}
            <Outcome value={entry.outcome} />
            {entry.reason ? (
              <span className="block text-xs">Reason: {entry.reason}</span>
            ) : null}
            {entry.detail ? (
              <span className="block text-xs text-muted-foreground">{entry.detail}</span>
            ) : null}
          </span>
          <span className="min-w-0 wrap-anywhere text-muted-foreground">
            <span className="mr-1 text-xs font-medium sm:hidden">Actor</span>
            {breakable(entry.actor)}
          </span>
          <span className="min-w-0 wrap-anywhere text-muted-foreground">
            {entry.target ? (
              <>
                <span className="mr-1 text-xs font-medium sm:hidden">{targetLabel}</span>
                {entry.targetHref ? (
                  <LinkComponent
                    href={entry.targetHref}
                    className={`${FOCUS_RING} inline-flex min-h-11 min-w-11 max-w-full items-center font-medium underline decoration-border underline-offset-4 hover:decoration-foreground`}
                  >
                    {/* One flex item, or each piece of an address would be its own. */}
                    <span className="min-w-0">{breakable(entry.target)}</span>
                  </LinkComponent>
                ) : (
                  breakable(entry.target)
                )}
              </>
            ) : (
              <span className="sr-only">No {targetLabel.toLowerCase()}</span>
            )}
          </span>
          <span className="text-xs tabular-nums text-muted-foreground sm:whitespace-nowrap sm:text-right">
            {formatTimestamp(entry.createdAt, dateFormatter)}
          </span>
        </div>
      ))}
    </div>
  );
}
