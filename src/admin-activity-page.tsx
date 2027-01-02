// The staff activity log. No directive: filters are a GET form and pages are
// links, so it renders in Server Components.
import * as React from "react";

import {
  ADMIN_PAGE_SIZE,
  ADMIN_UNRECOGNISED_VENDOR,
  adminActionLabel,
  adminActivityActions,
  adminActivityHref,
  adminActivityVendor,
  type AdminActivityState,
  type AdminLegacyAction,
} from "./admin-list-params";
import type { AdminManifest } from "./admin-manifest";
import {
  ADMIN_MAIN,
  AdminLinkButton,
  AdminListBody,
  DefaultAdminForm,
  DefaultAdminLink,
  type AdminFormComponent,
  type AdminLinkComponent,
} from "./admin-page-parts";
import { AuditLogTable, type AuditLogEntry } from "./audit-log-table";
import { PageHeader } from "./page-header";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { FOCUS_RING_FLUSH } from "./recipes";

export type AdminActivityPageProps = {
  manifest: Pick<AdminManifest, "capabilities">;
  /** The list given to `parseAdminActivityParams`. */
  legacyActions?: readonly AdminLegacyAction[];
  /** From `parseAdminActivityParams`. */
  state: AdminActivityState;
  /** The current page and the count across all pages. `null` when loading failed. */
  result: { rows: AuditLogEntry[]; total: number } | null;
  pageSize?: number;
  path?: string;
  description?: React.ReactNode;
  /** The name behind `state.vendor`, when the kit can find it. */
  vendorName?: string | null;
  /** Heading of the target column. Default "Vendor". */
  targetLabel?: string;
  LinkComponent?: AdminLinkComponent;
  FormComponent?: AdminFormComponent;
};

const FIELD = "flex min-w-0 flex-col gap-1 text-sm font-medium";

function Filters({
  actions,
  state,
  path,
  FormComponent,
}: {
  actions: readonly AdminLegacyAction[];
  state: AdminActivityState;
  path: string;
  FormComponent: AdminFormComponent;
}) {
  const vendor = adminActivityVendor(state);
  return (
    <FormComponent
      key={adminActivityHref(path, state, {})}
      action={path}
      aria-label="Filter activity"
      className="grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap"
    >
      {vendor && <input type="hidden" name="vendor" value={vendor} />}
      {actions.length > 0 && (
        <label className={`${FIELD} col-span-2 sm:w-56`}>
          Action
          <select
            name="action"
            defaultValue={state.action ?? ""}
            className={`h-11 w-full rounded-md border border-input bg-background px-3 text-base ${FOCUS_RING_FLUSH} md:text-sm`}
          >
            <option value="">All actions</option>
            {actions.map(({ name, label }) => (
              <option key={name} value={name}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className={FIELD}>
        From
        <Input type="date" name="from" size="lg" defaultValue={state.from ?? ""} />
      </label>
      <label className={FIELD}>
        To
        <Input type="date" name="to" size="lg" defaultValue={state.to ?? ""} />
      </label>
      <Button type="submit" variant="outline" className="h-11 px-4">
        Apply
      </Button>
    </FormComponent>
  );
}

export function AdminActivityPage({
  manifest,
  legacyActions = [],
  state,
  result,
  pageSize = ADMIN_PAGE_SIZE,
  path = "/admin/activity",
  description,
  vendorName,
  targetLabel = "Vendor",
  LinkComponent = DefaultAdminLink,
  FormComponent = DefaultAdminForm,
}: AdminActivityPageProps): React.ReactElement {
  const vendor = adminActivityVendor(state);
  return (
    <main className={ADMIN_MAIN}>
      <PageHeader title="Activity" description={description} />
      {vendor && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="min-w-0 text-sm wrap-anywhere">
            Vendor: {vendor === ADMIN_UNRECOGNISED_VENDOR ? "Not recognised" : vendorName || vendor}
          </p>
          <AdminLinkButton
            href={adminActivityHref(path, state, { vendor: null })}
            LinkComponent={LinkComponent}
          >
            Show all vendors
          </AdminLinkButton>
        </div>
      )}
      <AdminListBody
        result={result}
        what="activity"
        one="entry"
        many="entries"
        nothingTitle="No activity yet"
        noMatchTitle="No activity matches"
        filtered={Boolean(state.action || state.from || state.to || vendor)}
        page={state.page}
        pageSize={pageSize}
        hrefFor={(page) => adminActivityHref(path, state, { page })}
        retryHref={adminActivityHref(path, state)}
        clearHref={path}
        LinkComponent={LinkComponent}
        filters={
          <Filters
            actions={adminActivityActions(manifest, legacyActions)}
            state={state}
            path={path}
            FormComponent={FormComponent}
          />
        }
        renderRows={(rows) => (
          <AuditLogTable
            entries={rows}
            targetLabel={targetLabel}
            LinkComponent={LinkComponent}
            formatAction={(name) => adminActionLabel(manifest, legacyActions, name)}
          />
        )}
      />
    </main>
  );
}
