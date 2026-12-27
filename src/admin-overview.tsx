// A kit's staff overview. The order of its parts is the portal standard, so
// props fill the parts and cannot move them. The DOM order is the reading and
// phone order; from `lg` the grid places it in two columns. No directive.
import * as React from "react";

import {
  ADMIN_MAIN,
  ADMIN_OVERVIEW_GRID,
  ADMIN_OVERVIEW_MAIN,
  ADMIN_VALUE_LINK,
  AdminLoadError,
  AdminSectionBlock,
  AdminStrip,
  AdminVendorStatus,
  DefaultAdminLink,
  hasContent,
  type AdminLinkComponent,
} from "./admin-page-parts";
import { ADMIN_VENDOR_STATUSES } from "./admin-list-params";
import type { AdminAttentionItem } from "./admin-vendor-page";
import type { VendorActivityStatus } from "./contracts/vendor-activity";
import { cn } from "./lib/utils";
import { PageHeader } from "./page-header";
import { GROUP } from "./recipes";
import { TYPE } from "./typography";

export type AdminOverviewAttentionItem = AdminAttentionItem & {
  /** A vendor status, or the kit's own element where vendors have none. */
  status?: VendorActivityStatus | React.ReactElement | null;
};

export type AdminOverviewMetric = {
  label: string;
  value: React.ReactNode;
  detail?: React.ReactNode;
  /** Makes the whole cell a link. */
  href?: string;
};

export type AdminOverviewShortcut = {
  label: string;
  value: React.ReactNode;
  /** Makes the whole row a link. */
  href?: string;
};

export type AdminOverviewShortcutGroup = {
  title: string;
  items: readonly AdminOverviewShortcut[];
};

export type AdminOverviewProps = {
  /** Default "Overview". */
  title?: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  /** `null` when loading failed. */
  attention: readonly AdminOverviewAttentionItem[] | null;
  /** `null` when loading failed; `[]` drops the section. One to eight fill every row. */
  metrics: readonly AdminOverviewMetric[] | null;
  /** The main panel. `content` is the kit's own table or list, with its own card. */
  activity?: { title?: string; content: React.ReactNode; action?: React.ReactNode };
  /** Blocks of counts beside the main column. */
  shortcuts?: readonly AdminOverviewShortcutGroup[];
  /** The kit's other sections, below everything at full width. */
  children?: React.ReactNode;
  /** Defaults to reloading the current URL. */
  retryHref?: string;
  LinkComponent?: AdminLinkComponent;
};

const TAPPABLE =
  "transition-colors hover:bg-muted active:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

function AttentionStatus({ status }: { status: AdminOverviewAttentionItem["status"] }) {
  if (!status) return null;
  if (typeof status !== "string") return status;
  return Object.hasOwn(ADMIN_VENDOR_STATUSES, status) ? <AdminVendorStatus status={status} /> : null;
}

function Attention({
  items,
  LinkComponent,
}: {
  items: readonly AdminOverviewAttentionItem[];
  LinkComponent: AdminLinkComponent;
}) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing needs attention.</p>;
  }
  return (
    <ul className={cn(GROUP, "divide-y")}>
      {items.map((item) => (
        <li key={item.id} className="px-4 py-3 text-sm wrap-anywhere">
          {/* Reversed wrapping keeps a status that does not fit above its title. */}
          <div className="flex flex-wrap-reverse items-center justify-between gap-x-2">
            {item.href ? (
              <LinkComponent href={item.href} className={cn(ADMIN_VALUE_LINK, "font-semibold")}>
                {item.title}
              </LinkComponent>
            ) : (
              <p className="flex min-h-8 min-w-0 items-center font-semibold">{item.title}</p>
            )}
            <AttentionStatus status={item.status} />
          </div>
          {item.detail ? <p className="text-muted-foreground">{item.detail}</p> : null}
        </li>
      ))}
    </ul>
  );
}

function metricCell(metric: AdminOverviewMetric, LinkComponent: AdminLinkComponent) {
  const body = (
    <>
      <span className="text-xs text-muted-foreground">{metric.label}</span>
      <span className={cn(TYPE.statValue, "font-bold tabular-nums")}>{metric.value}</span>
      {metric.detail ? (
        <span className="text-xs text-muted-foreground">{metric.detail}</span>
      ) : null}
    </>
  );
  const className = "flex min-h-11 flex-1 flex-col gap-1 px-4 py-3.5 wrap-break-word";
  return metric.href ? (
    <LinkComponent href={metric.href} className={cn(className, TAPPABLE)}>
      {body}
    </LinkComponent>
  ) : (
    <div className={className}>{body}</div>
  );
}

function Shortcuts({
  items,
  LinkComponent,
}: {
  items: readonly AdminOverviewShortcut[];
  LinkComponent: AdminLinkComponent;
}) {
  const row = "flex min-h-11 items-center justify-between gap-3 px-4 py-2 text-sm";
  const value = "shrink-0 font-semibold tabular-nums";
  return (
    <ul className={cn(GROUP, "divide-y overflow-hidden")}>
      {items.map((item) => (
        <li key={item.label}>
          {item.href ? (
            <LinkComponent href={item.href} className={cn(row, TAPPABLE)}>
              <span className="min-w-0 wrap-anywhere underline decoration-border underline-offset-4">
                {item.label}
              </span>{" "}
              <span className={value}>{item.value}</span>
            </LinkComponent>
          ) : (
            <div className={row}>
              <span className="min-w-0 wrap-anywhere">{item.label}</span>{" "}
              <span className={value}>{item.value}</span>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function columns(hasMain: boolean, blocks: number) {
  if (hasMain) return ADMIN_OVERVIEW_GRID;
  // Without a main column the side blocks share the width.
  return blocks > 0 && "lg:grid lg:grid-cols-2 lg:items-start";
}

function SideColumn({
  groups,
  LinkComponent,
}: {
  groups: readonly AdminOverviewShortcutGroup[];
  LinkComponent: AdminLinkComponent;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      {groups.map((group) => (
        <AdminSectionBlock key={group.title} title={group.title} className="mt-0">
          <Shortcuts items={group.items} LinkComponent={LinkComponent} />
        </AdminSectionBlock>
      ))}
    </div>
  );
}

function MainColumn({
  metrics,
  feed,
  retryHref,
  LinkComponent,
}: {
  metrics: AdminOverviewProps["metrics"];
  feed: NonNullable<AdminOverviewProps["activity"]> | null;
  retryHref: string;
  LinkComponent: AdminLinkComponent;
}) {
  return (
    <div className={ADMIN_OVERVIEW_MAIN}>
      {metrics === null || metrics.length > 0 ? (
        <AdminSectionBlock title="Key numbers" className="mt-0">
          {metrics ? (
            <AdminStrip
              label="Key numbers"
              cells={metrics.map((metric) => metricCell(metric, LinkComponent))}
            />
          ) : (
            <AdminLoadError what="the key numbers" retryHref={retryHref} />
          )}
        </AdminSectionBlock>
      ) : null}
      {feed && (
        <AdminSectionBlock
          title={feed.title ?? "Recent activity"}
          aside={feed.action}
          className="mt-0"
        >
          {feed.content}
        </AdminSectionBlock>
      )}
    </div>
  );
}

export function AdminOverview({
  title = "Overview",
  description,
  actions,
  attention,
  metrics,
  activity,
  shortcuts = [],
  children,
  // "?" is the current path; React drops an empty href.
  retryHref = "?",
  LinkComponent = DefaultAdminLink,
}: AdminOverviewProps): React.ReactElement {
  const feed = activity && hasContent(activity.content) ? activity : null;
  const hasMain = metrics?.length !== 0 || feed !== null;
  const blocks = shortcuts.filter((group) => group.items.length > 0);

  return (
    <main className={ADMIN_MAIN}>
      <PageHeader title={title} description={description} actions={actions} />
      <div className={cn("flex flex-col gap-6", columns(hasMain, blocks.length))}>
        <AdminSectionBlock title="Needs attention" className="mt-0 min-w-0">
          {attention ? (
            <Attention items={attention} LinkComponent={LinkComponent} />
          ) : (
            <AdminLoadError what="what needs attention" retryHref={retryHref} />
          )}
        </AdminSectionBlock>
        {hasMain && (
          <MainColumn
            metrics={metrics}
            feed={feed}
            retryHref={retryHref}
            LinkComponent={LinkComponent}
          />
        )}
        {blocks.length > 0 && <SideColumn groups={blocks} LinkComponent={LinkComponent} />}
      </div>
      {hasContent(children) && <div className="mt-8">{children}</div>}
    </main>
  );
}
