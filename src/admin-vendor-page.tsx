// One vendor's staff page. The order of its parts is the portal standard, so
// props fill the parts and cannot move them. No directive.
import * as React from "react";
import { ArrowLeft, TriangleAlert } from "lucide-react";

import {
  ADMIN_MAIN,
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
import { GROUP } from "./recipes";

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
  status?: VendorActivityStatus | null;
  /** The first six are shown. */
  facts?: readonly AdminKeyFact[];
  attention: readonly AdminAttentionItem[];
  activity: AuditLogEntry[];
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
  backHref?: string;
  /** Where "All activity" goes. */
  activityHref?: string;
  /** Defaults to reloading the current URL. */
  retryHref?: string;
  LinkComponent?: AdminLinkComponent;
};

const VALUE_LINK =
  "inline-flex min-h-11 min-w-11 items-center underline decoration-border underline-offset-4 hover:decoration-foreground";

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
  return (
    <dl className={cn(GROUP, "grid grid-cols-2 gap-x-4 gap-y-4 px-5 py-4 sm:grid-cols-3")}>
      {facts.slice(0, ADMIN_KEY_FACTS_MAX).map((fact) => (
        <div key={fact.label} className="min-w-0">
          <dt className="text-xs text-muted-foreground">{fact.label}</dt>
          <dd className="mt-0.5 text-sm font-medium wrap-anywhere tabular-nums">
            {fact.href ? (
              <LinkComponent href={fact.href} className={VALUE_LINK}>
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
              <LinkComponent href={item.href} className={cn(VALUE_LINK, "font-medium")}>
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

export function AdminVendorPage({
  manifest,
  legacyActions = [],
  vendor,
  actions,
  panels = [],
  backHref = "/admin/vendors",
  activityHref,
  // "?" is the current path; React drops an empty href.
  retryHref = "?",
  LinkComponent = DefaultAdminLink,
}: AdminVendorPageProps): React.ReactElement {
  const back = (
    <LinkComponent
      href={backHref}
      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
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

  return (
    <main className={ADMIN_MAIN}>
      <PageHeader back={back} title={vendor.name} className="mb-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <AdminVendorStatus status={vendor.status} />
          {vendor.email ? <span className="min-w-0 wrap-anywhere">{vendor.email}</span> : null}
        </div>
      </PageHeader>
      <KeyFacts facts={vendor.facts ?? []} LinkComponent={LinkComponent} />
      {hasContent(actions) && (
        <AdminSectionBlock title="Actions">
          <div className="flex flex-wrap items-start gap-2">{actions}</div>
        </AdminSectionBlock>
      )}
      <AdminSectionBlock title="Needs attention">
        <Attention items={vendor.attention} LinkComponent={LinkComponent} />
      </AdminSectionBlock>
      {panels.filter((panel) => hasContent(panel.content)).map((panel) => (
        <AdminSectionBlock key={panel.title} title={panel.title}>
          {panel.content}
        </AdminSectionBlock>
      ))}
      <AdminSectionBlock
        title="Recent activity"
        aside={
          activityHref ? (
            <AdminLinkButton href={activityHref} LinkComponent={LinkComponent} variant="ghost">
              All activity
            </AdminLinkButton>
          ) : null
        }
      >
        <AuditLogTable
          entries={vendor.activity}
          targetLabel="Vendor"
          LinkComponent={LinkComponent}
          formatAction={(name) => adminActionLabel(manifest, legacyActions, name)}
        />
      </AdminSectionBlock>
    </main>
  );
}
