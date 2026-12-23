import * as React from "react";
import { DataTablePager, type DataTablePagerProps } from "./data-table-pager";
import { DataTableScroll } from "./data-table-scroll";
import { cn } from "./lib/utils";

export interface DataTableColumn<T> {
  /** Text or any node. Plain text wraps at word boundaries; only a single overlong word breaks. */
  header: React.ReactNode;
  /**
   * React key for this column. Defaults to `header` when it is a string, else the column index;
   * set it when headers are nodes or two columns share a label so keys stay stable and unique.
   */
  id?: string;
  cell: (row: T) => React.ReactNode;
  /**
   * "end" right-aligns the header and every cell (following text direction),
   * uses tabular figures and keeps a cell on one line, so amounts line up and
   * never split. Use it for numeric columns. Defaults to "start".
   */
  align?: "start" | "end";
  /** Applied to both the header cell and every body cell in this column. Composes with `align`. */
  className?: string;
}

export interface DataTablePagination extends Pick<DataTablePagerProps, "onPageChange" | "labels"> {
  /** 1-based; clamped to the last page. */
  page: number;
  /** Rows per page; anything below 1 or not a number is treated as 1. */
  pageSize: number;
}

export interface DataTableProps<T> {
  rows: T[];
  columns: DataTableColumn<T>[];
  getRowKey: (row: T) => string;
  /** Shown instead of the table when `rows` is empty. Text or any node. */
  emptyState?: React.ReactNode;
  /** Shows one page of `rows` with previous / next controls. Omit to show every row. */
  pagination?: DataTablePagination;
  /** Accessible name for the table. Read by screen readers only, never drawn. */
  caption?: string;
  /**
   * Keeps the first column in view while the table scrolls sideways, and makes
   * the scroll area a keyboard stop. The column is painted `bg-background`; on
   * another surface set that column's `className`, e.g. "bg-card".
   */
  stickyFirstColumn?: boolean;
}

const END = "text-end tabular-nums";
const HEADER_WRAP = "text-left break-words";

// overflow-wrap: break-word does not lower a column's min-content width, so a
// long email would widen the table past its wrapper; wrap-anywhere would fix
// that but also lets the table layout squeeze short words mid-word. Wrapping
// only whitespace-free runs past this length keeps ordinary words whole.
const LONG_TOKEN = 16;

function wrapLongTokens(value: React.ReactNode): React.ReactNode {
  if (typeof value !== "string") return value;
  const parts = value.split(/(\s+)/);
  if (!parts.some((part) => part.length > LONG_TOKEN)) return value;
  return parts.map((part, i) =>
    part.length > LONG_TOKEN ? (
      <span key={i} className="wrap-anywhere">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

// Opaque, so columns scrolling underneath never show through. Hover lays the
// row's translucent tint over that base instead of replacing it.
const STICKY_CELL =
  "sticky left-0 z-[1] bg-background after:bg-border after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-px after:opacity-0 group-data-[scrolled=true]/scroll:after:opacity-100 group-hover/row:bg-linear-to-r group-hover/row:from-muted/50 group-hover/row:to-muted/50";

// Table cells ignore max-width, so the limit sits on a box inside the cell.
// `whitespace-normal` undoes the nowrap an end-aligned cell passes down, and
// the auto margin aligns the box itself, which `text-end` cannot move.
function pinned(content: React.ReactNode, end: boolean) {
  return (
    <div
      className={cn("w-max max-w-36 whitespace-normal wrap-anywhere sm:max-w-xs", end && "ms-auto")}
    >
      {content}
    </div>
  );
}

const columnKey = <T,>(col: DataTableColumn<T>, index: number) =>
  col.id ?? (typeof col.header === "string" ? col.header : String(index));

/**
 * The rows-of-columns list shell shared across every kit's transaction/
 * booking/job-history tables — self-contained (plain `<table>` + Tailwind,
 * not a wrapper over each consumer's own shadcn `Table`) so it carries no
 * cross-package import-path dependency, same reasoning as `AuditLogTable`.
 * Classes mirror shadcn/ui's own `Table` primitives so a migrated table is
 * visually identical to today's. `columns` is caller-supplied (same
 * "caller supplies the shape" contract as `AuditLogTable`/`StatusBadge`) —
 * this component owns only the table shell, never the domain columns.
 */
export function DataTable<T>({
  rows,
  columns,
  getRowKey,
  emptyState,
  pagination,
  caption,
  stickyFirstColumn,
}: DataTableProps<T>) {
  if (rows.length === 0) {
    return <div className="text-sm text-muted-foreground">{emptyState ?? "No data yet."}</div>;
  }

  // The pager lives in its own client module and is mounted only when the
  // caller paginates, so a table without `pagination` stays usable from a
  // Server Component.
  const pageSize = pagination ? Math.max(1, Math.floor(pagination.pageSize) || 1) : rows.length;
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const requested = pagination && Number.isFinite(pagination.page) ? pagination.page : 1;
  const page = Math.min(Math.max(1, requested), pageCount);
  const visible = pagination ? rows.slice((page - 1) * pageSize, page * pageSize) : rows;

  const rowClass = cn(
    stickyFirstColumn && "group/row",
    "border-b transition-colors hover:bg-muted/50",
  );

  const table = (
      <table className="w-full caption-bottom text-sm">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead className="[&_tr]:border-b">
          <tr className={rowClass}>
            {columns.map((col, i) => (
              <th
                key={columnKey(col, i)}
                className={cn(
                  "h-10 px-2 align-middle font-medium text-foreground",
                  col.align === "end" ? cn(END, "whitespace-nowrap") : HEADER_WRAP,
                  stickyFirstColumn && i === 0 && STICKY_CELL,
                  col.className,
                )}
              >
                {stickyFirstColumn && i === 0 ? pinned(col.header, col.align === "end") : col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_tr:last-child]:border-0">
          {visible.map((row) => (
            <tr key={getRowKey(row)} className={rowClass}>
              {columns.map((col, i) => (
                <td
                  key={columnKey(col, i)}
                  className={cn(
                    "p-2 align-middle",
                    col.align === "end" ? cn(END, "whitespace-nowrap") : "break-words",
                    stickyFirstColumn && i === 0 && STICKY_CELL,
                    col.className,
                  )}
                >
                  {stickyFirstColumn && i === 0
                    ? pinned(col.cell(row), col.align === "end")
                    : wrapLongTokens(col.cell(row))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
  );

  return (
    <div>
      {stickyFirstColumn ? (
        <DataTableScroll label={caption ?? "Table"}>{table}</DataTableScroll>
      ) : (
        <div className="relative w-full overflow-x-auto">{table}</div>
      )}
      {pagination && pageCount > 1 && (
        <DataTablePager
          page={page}
          pageCount={pageCount}
          onPageChange={pagination.onPageChange}
          labels={pagination.labels}
        />
      )}
    </div>
  );
}
