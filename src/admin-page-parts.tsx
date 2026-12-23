// The pieces the staff page templates share. No directive and no hooks: the
// templates render in Server Components and everything here works by plain
// links, so nothing needs a router.
import * as React from "react";
import { TriangleAlert } from "lucide-react";

import { ADMIN_VENDOR_STATUSES } from "./admin-list-params";
import type { AdminShellLinkProps } from "./admin-shell";
import type { VendorActivityStatus } from "./contracts/vendor-activity";
import { EmptyState } from "./empty-state";
import { cn } from "./lib/utils";
import { BLOCK_TITLE, GROUP } from "./recipes";
import { StatusBadge } from "./status-badge";
import { Button } from "./ui/button";

export type AdminLinkComponent = React.ComponentType<AdminShellLinkProps>;

export type AdminFormProps = React.FormHTMLAttributes<HTMLFormElement> & { action: string };

/** `next/form` fits this. */
export type AdminFormComponent = React.ComponentType<AdminFormProps>;

export function DefaultAdminLink(props: AdminShellLinkProps) {
  return <a {...props} />;
}

export function DefaultAdminForm(props: AdminFormProps) {
  return <form method="get" {...props} />;
}

export const ADMIN_MAIN = "mx-auto w-full max-w-5xl px-5 py-7";

/** The status word every kit shows. A missing or unknown status is said in words. */
export function AdminVendorStatus({ status }: { status?: VendorActivityStatus | null }) {
  if (!status || !Object.hasOwn(ADMIN_VENDOR_STATUSES, status)) {
    return <span className="text-sm text-muted-foreground">No status</span>;
  }
  return <StatusBadge status={status} config={ADMIN_VENDOR_STATUSES} />;
}

/** Whether a node would put anything on the page, looking through arrays and fragments. */
export function hasContent(node: React.ReactNode): boolean {
  if (node === null || node === undefined || typeof node === "boolean" || node === "") return false;
  if (Array.isArray(node)) return node.some(hasContent);
  if (React.isValidElement<{ children?: React.ReactNode }>(node) && node.type === React.Fragment) {
    return hasContent(node.props.children);
  }
  return true;
}

export function AdminSectionBlock({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  // No `useId`: a hook would get this chunk marked "use client".
  return (
    <section aria-label={title} className="mt-8 space-y-3">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <h2 className={BLOCK_TITLE}>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function AdminLinkButton({
  href,
  LinkComponent,
  variant = "outline",
  children,
  ...rest
}: {
  href: string;
  LinkComponent: AdminLinkComponent;
  variant?: "default" | "outline" | "ghost";
  children: React.ReactNode;
  "aria-current"?: "true";
}) {
  return (
    <Button asChild variant={variant} className="h-11 min-w-11 px-4">
      <LinkComponent href={href} {...rest}>
        {children}
      </LinkComponent>
    </Button>
  );
}

/** The failed state. A plain anchor, so trying again always reloads from the server. */
export function AdminLoadError({ what, retryHref }: { what: string; retryHref: string }) {
  return (
    <div
      role="alert"
      className={cn(GROUP, "flex flex-col items-start gap-3 border-destructive/50 px-5 py-6")}
    >
      <p className="flex items-center gap-2 text-sm font-medium text-destructive">
        <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
        Could not load {what}.
      </p>
      <Button asChild variant="outline" className="h-11 px-4">
        <a href={retryHref}>Try again</a>
      </Button>
    </div>
  );
}

/**
 * What a list shows instead of rows: nothing yet, no results for the filters,
 * or a page past the end.
 */
function AdminListEmpty({
  total,
  filtered,
  nothingTitle,
  noMatchTitle,
  clearHref,
  lastPageHref,
  LinkComponent,
}: {
  total: number;
  filtered: boolean;
  nothingTitle: string;
  noMatchTitle: string;
  clearHref: string;
  lastPageHref: string;
  LinkComponent: AdminLinkComponent;
}) {
  if (total > 0) {
    return (
      <EmptyState
        title="That page is empty"
        description="The list is shorter than it was."
        actions={
          <AdminLinkButton href={lastPageHref} LinkComponent={LinkComponent}>
            Go to the last page
          </AdminLinkButton>
        }
      />
    );
  }
  if (!filtered) return <EmptyState title={nothingTitle} />;
  return (
    <EmptyState
      title={noMatchTitle}
      description="Try fewer filters."
      actions={
        <AdminLinkButton href={clearHref} LinkComponent={LinkComponent}>
          Clear filters
        </AdminLinkButton>
      }
    />
  );
}

function AdminResultCount({
  page,
  pageSize,
  total,
  shown,
  one,
  many,
}: {
  page: number;
  pageSize: number;
  total: number;
  shown: number;
  one: string;
  many: string;
}) {
  const number = (value: number) => value.toLocaleString("en-SG");
  const noun = total === 1 ? one : many;
  const first = (page - 1) * pageSize + 1;
  return (
    <p role="status" className="text-sm text-muted-foreground tabular-nums">
      {total > shown && shown > 0
        ? `${number(first)} to ${number(first + shown - 1)} of ${number(total)} ${noun}`
        : `${number(total)} ${noun}`}
    </p>
  );
}

/** `DataTablePager`'s look with links, since the server pages these lists. */
function AdminPager({
  page,
  pageCount,
  hrefFor,
  LinkComponent,
}: {
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
  LinkComponent: AdminLinkComponent;
}) {
  if (pageCount <= 1 || page > pageCount) return null;
  const step = (target: number, label: string) =>
    target >= 1 && target <= pageCount ? (
      <AdminLinkButton href={hrefFor(target)} LinkComponent={LinkComponent}>
        {label}
      </AdminLinkButton>
    ) : (
      <Button type="button" variant="outline" className="h-11 px-4" disabled>
        {label}
      </Button>
    );
  return (
    <nav aria-label="Pagination" className="mt-3 flex flex-wrap items-center justify-between gap-3">
      {step(page - 1, "Previous page")}
      {/* Its own line on a phone, where both buttons leave no room beside them. */}
      <span className="order-first w-full text-center text-sm text-muted-foreground sm:order-none sm:w-auto">
        Page {page} of {pageCount}
      </span>
      {step(page + 1, "Next page")}
    </nav>
  );
}

/**
 * Everything under a list page's header. The failed, nothing-yet, no-results
 * and past-the-end states are decided here so both lists agree on them.
 */
export function AdminListBody<T>({
  result,
  what,
  one,
  many,
  nothingTitle,
  noMatchTitle,
  filtered,
  page,
  pageSize,
  hrefFor,
  retryHref,
  clearHref,
  filters,
  renderRows,
  LinkComponent,
}: {
  result: { rows: T[]; total: number } | null;
  what: string;
  one: string;
  many: string;
  nothingTitle: string;
  noMatchTitle: string;
  filtered: boolean;
  page: number;
  pageSize: number;
  hrefFor: (page: number) => string;
  retryHref: string;
  clearHref: string;
  filters: React.ReactNode;
  renderRows: (rows: T[]) => React.ReactNode;
  LinkComponent: AdminLinkComponent;
}) {
  if (!result) return <AdminLoadError what={what} retryHref={retryHref} />;
  const { rows, total } = result;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  return (
    <>
      {(total > 0 || filtered) && filters}
      {total > 0 && (
        <div className="mt-5 mb-2 flex min-h-11 flex-wrap items-center justify-between gap-2">
          <AdminResultCount
            page={page}
            pageSize={pageSize}
            total={total}
            shown={rows.length}
            one={one}
            many={many}
          />
          {filtered && (
            <AdminLinkButton href={clearHref} LinkComponent={LinkComponent} variant="ghost">
              Clear filters
            </AdminLinkButton>
          )}
        </div>
      )}
      {rows.length > 0 ? (
        renderRows(rows)
      ) : (
        <div className={total === 0 && filtered ? "mt-5" : undefined}>
          <AdminListEmpty
            total={total}
            filtered={filtered}
            nothingTitle={nothingTitle}
            noMatchTitle={noMatchTitle}
            clearHref={clearHref}
            lastPageHref={hrefFor(pageCount)}
            LinkComponent={LinkComponent}
          />
        </div>
      )}
      <AdminPager
        page={page}
        pageCount={pageCount}
        hrefFor={hrefFor}
        LinkComponent={LinkComponent}
      />
    </>
  );
}
