// One vendor's staff page. The order of its parts is the portal standard, so
// props fill the parts and cannot move them. No directive.
import * as React from "react";
import { ArrowLeft, TriangleAlert } from "lucide-react";

import {
  ADMIN_MAIN,
  ADMIN_VALUE_LINK,
  ADMIN_VENDOR_GRID,
  ADMIN_VENDOR_PANELS,
  ADMIN_VENDOR_WIDE_COLUMN,
  ADMIN_VENDOR_WIDE_COLUMNS,
  ADMIN_VENDOR_WIDE_PANELS,
  AdminLinkButton,
  AdminLoadError,
  AdminSectionBlock,
  AdminVendorStatus,
  DefaultAdminLink,
  hasContent,
  type AdminLinkComponent,
} from "./admin-page-parts";
import { adminActionLabel, type AdminLegacyAction } from "./admin-list-params";
import type { AdminManifest } from "./admin-manifest";
import { AuditLogTable, type AuditLogEntry } from "./audit-log-table";
import type { VendorActivityStatus } from "./contracts/vendor-activity";
import { cn } from "./lib/utils";
import { PageHeader } from "./page-header";
import { GROUP, FOCUS_RING } from "./recipes";

export const ADMIN_KEY_FACTS_MAX = 6;

export type AdminKeyFact = {
  label: string;
  value: React.ReactNode;
  /** Makes the value a link, e.g. a plan to the hub where it is changed. */
  href?: string;
};

export type AdminAttentionItem = {
  id: string;
  title: React.ReactNode;
  detail?: React.ReactNode;
  href?: string;
};

export type AdminVendorDetail = {
  name: string;
  email?: string | null;
  /** Leave out for a kit with no vendor status. `null` reads "No status". */
  status?: VendorActivityStatus | null;
  /** The first six are shown. */
  facts?: readonly AdminKeyFact[];
  attention: readonly AdminAttentionItem[];
  /** `null` when this part alone failed to load; the rest of the page shows. */
  activity: AuditLogEntry[] | null;
};

export type AdminVendorPageProps = {
  manifest: Pick<AdminManifest, "capabilities">;
  /** `null` when loading failed. An unknown vendor is the kit's `notFound()`. */
  vendor: AdminVendorDetail | null;
  /** Names old audit rows use, as on the Activity page. */
  legacyActions?: readonly AdminLegacyAction[];
  /**
   * `AdminActionDialog` buttons. Leave out when the kit has no staff actions.
   * The section is dropped when there is nothing to render, but a component
   * that itself returns null cannot be detected.
   */
  actions?: React.ReactNode;
  /**
   * The kit's own sections, between "Needs attention" and "Recent activity".
   * One with nothing to render is dropped, on the same rule as `actions`.
   */
  panels?: readonly { title: string; content: React.ReactNode }[];
  /**
   * From `xl`: `"side"` puts the panels in a column beside needs attention and
   * recent activity; `"wide"` stacks the three at full width, with the panels
   * in two columns. Give `AdminVendorPageSkeleton` the same value.
   */
  panelsLayout?: "side" | "wide";
  /**
   * With `"wide"`, how many of `panels`, counted as passed, go in the first
   * column from `xl`; the rest go in the second. Defaults to half, rounded up.
   */
  firstColumnPanels?: number;
  backHref?: string;
  /** Where "All activity" goes. */
  activityHref?: string;
  /** Defaults to reloading the current URL. */
  retryHref?: string;
  LinkComponent?: AdminLinkComponent;
};

// One row from `lg` whatever the count, and no cell left alone on a row below
// it: where a count does not divide, the first fact spans two.
const FACTS: Record<number, { columns: string; first?: string }> = {
  1: { columns: "grid-cols-1" },
  2: { columns: "grid-cols-2" },
  3: { columns: "grid-cols-2 sm:grid-cols-3", first: "col-span-2 sm:col-span-1" },
  4: { columns: "grid-cols-2 lg:grid-cols-4" },
  5: { columns: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5", first: "col-span-2 lg:col-span-1" },
  6: { columns: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6" },
};

// A pseudo-element gives a linked value its 44px target, so it sits level with
// the plain values and the focus ring hugs the value instead of the label.
const FACT_LINK =
  `${FOCUS_RING} relative inline-block min-w-11 rounded-sm underline decoration-border underline-offset-4 hover:decoration-foreground after:absolute after:inset-x-0 after:-inset-y-3`;

function KeyFacts({
  facts,
  LinkComponent,
}: {
  facts: readonly AdminKeyFact[];
  LinkComponent: AdminLinkComponent;
}) {
  if (facts.length === 0) return null;
  if (facts.length > ADMIN_KEY_FACTS_MAX && process.env.NODE_ENV !== "production") {
    console.warn(
      `AdminVendorPage shows ${ADMIN_KEY_FACTS_MAX} key facts; ${facts.length} were given.`,
    );
  }
  const shown = facts.slice(0, ADMIN_KEY_FACTS_MAX);
  const { columns, first } = FACTS[shown.length];
  return (
    <dl className={cn(GROUP, "grid gap-x-4 gap-y-4 px-5 py-4", columns)}>
      {shown.map((fact, index) => (
        <div key={fact.label} className={cn("min-w-0", index === 0 && first)}>
          <dt className="text-xs text-muted-foreground">{fact.label}</dt>
          <dd className="mt-0.5 text-sm font-medium wrap-anywhere tabular-nums">
            {fact.href ? (
              <LinkComponent href={fact.href} className={FACT_LINK}>
                {fact.value}
              </LinkComponent>
            ) : (
              fact.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Attention({
  items,
  LinkComponent,
}: {
  items: readonly AdminAttentionItem[];
  LinkComponent: AdminLinkComponent;
}) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing needs attention.</p>;
  }
  return (
    <ul className={cn(GROUP, "divide-y")}>
      {items.map((item) => (
        <li key={item.id} className="flex gap-3 px-5 py-3 text-sm">
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
          <div className="min-w-0 wrap-anywhere">
            {item.href ? (
              <LinkComponent href={item.href} className={cn(ADMIN_VALUE_LINK, "font-medium")}>
                {item.title}
              </LinkComponent>
            ) : (
              <p className="font-medium">{item.title}</p>
            )}
            {item.detail ? <p className="text-muted-foreground">{item.detail}</p> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

type Panels = NonNullable<AdminVendorPageProps["panels"]>;

const shownPanels = (panels: Panels) => panels.filter((panel) => hasContent(panel.content));

const panelSections = (panels: Panels) =>
  panels.map((panel) => (
    <AdminSectionBlock key={panel.title} title={panel.title} className="mt-0">
      {panel.content}
    </AdminSectionBlock>
  ));

function KitPanels({
  panels,
  wide,
  firstCount = Math.ceil(panels.length / 2),
}: {
  panels: Panels;
  wide: boolean;
  firstCount?: number;
}) {
  const shown = shownPanels(panels);
  if (shown.length === 0) return null;
  if (!wide) return <div className={ADMIN_VENDOR_PANELS}>{panelSections(shown)}</div>;

  // Split before dropping empty panels, so one that gains or loses content
  // never sends another to the other column.
  const cut = Math.max(0, firstCount);
  const columns = [panels.slice(0, cut), panels.slice(cut)].map(shownPanels);
  // An empty column would leave half the page blank. Both wrappers stay in the
  // DOM either way, so panels are not remounted when a column empties.
  const split = columns.every((column) => column.length > 0);
  return (
    <div className={cn(ADMIN_VENDOR_WIDE_PANELS, split && ADMIN_VENDOR_WIDE_COLUMNS)}>
      {columns.map((column, index) => (
        <div key={index} className={cn("contents", split && ADMIN_VENDOR_WIDE_COLUMN)}>
          {panelSections(column)}
        </div>
      ))}
    </div>
  );
}

// The line under the name. `undefined` is a kit with no vendor status; `null`
// is a vendor that lacks one. Nothing at all leaves no empty line behind.
function summary({ status, email }: AdminVendorDetail) {
  if (status === undefined && !email) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {status !== undefined && <AdminVendorStatus status={status} />}
      {email ? <span className="min-w-0 wrap-anywhere">{email}</span> : null}
    </div>
  );
}

export function AdminVendorPage({
  manifest,
  legacyActions = [],
  vendor,
  actions,
  panels = [],
  panelsLayout = "side",
  firstColumnPanels,
  backHref = "/admin/vendors",
  activityHref,
  // "?" is the current path; React drops an empty href.
  retryHref = "?",
  LinkComponent = DefaultAdminLink,
}: AdminVendorPageProps): React.ReactElement {
  const back = (
    <LinkComponent
      href={backHref}
      className={`${FOCUS_RING} inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground`}
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      All vendors
    </LinkComponent>
  );

  if (!vendor) {
    return (
      <main className={ADMIN_MAIN}>
        <PageHeader back={back} title="Vendor" />
        <AdminLoadError what="this vendor" retryHref={retryHref} />
      </main>
    );
  }

  const hasPanels = shownPanels(panels).length > 0;
  const wide = panelsLayout === "wide";

  return (
    <main className={ADMIN_MAIN}>
      <PageHeader back={back} title={vendor.name} className="mb-5">
        {summary(vendor)}
      </PageHeader>
      <KeyFacts facts={vendor.facts ?? []} LinkComponent={LinkComponent} />
      {hasContent(actions) && (
        <AdminSectionBlock title="Actions">
          <div className="flex flex-wrap items-start gap-2">{actions}</div>
        </AdminSectionBlock>
      )}
      {/* The DOM order is the phone order; `panelsLayout` only places it from `xl`. */}
      <div
        className={cn("mt-8 flex flex-col gap-8", !wide && hasPanels && ADMIN_VENDOR_GRID)}
      >
        <AdminSectionBlock title="Needs attention" className="mt-0 min-w-0">
          <Attention items={vendor.attention} LinkComponent={LinkComponent} />
        </AdminSectionBlock>
        <KitPanels panels={panels} wide={wide} firstCount={firstColumnPanels} />
        <AdminSectionBlock
          title="Recent activity"
          className="mt-0 min-w-0"
          aside={
            activityHref ? (
              <AdminLinkButton href={activityHref} LinkComponent={LinkComponent} variant="ghost">
                All activity
              </AdminLinkButton>
            ) : null
          }
        >
          {vendor.activity === null ? (
            <AdminLoadError what="recent activity" retryHref={retryHref} />
          ) : (
            <AuditLogTable
              entries={vendor.activity}
              targetLabel="Vendor"
              LinkComponent={LinkComponent}
              formatAction={(name) => adminActionLabel(manifest, legacyActions, name)}
            />
          )}
        </AdminSectionBlock>
      </div>
    </main>
  );
}
