// The staff vendor list. No directive: it renders in Server Components, and the
// only client piece it uses (`SearchField`) takes plain strings.
import * as React from "react";

import {
  ADMIN_PAGE_SIZE,
  ADMIN_QUERY_MAX,
  ADMIN_VENDOR_FILTER_STATUSES,
  ADMIN_VENDOR_STATUSES,
  adminVendorListHref,
  type AdminListFilter,
  type AdminVendorListState,
} from "./admin-list-params";
import {
  ADMIN_MAIN,
  AdminLinkButton,
  AdminListBody,
  AdminVendorStatus,
  DefaultAdminForm,
  DefaultAdminLink,
  hasContent,
  type AdminFormComponent,
  type AdminLinkComponent,
} from "./admin-page-parts";
import type { VendorActivityStatus } from "./contracts/vendor-activity";
import { DataTable, type DataTableColumn } from "./data-table";
import { cn } from "./lib/utils";
import { PageHeader } from "./page-header";
import { GROUP, FOCUS_RING } from "./recipes";
import { SearchField } from "./search-field";
import { Button } from "./ui/button";

export type AdminVendorRow = {
  id: string;
  name: string;
  /** The vendor page. */
  href: string;
  email?: string | null;
  status?: VendorActivityStatus | null;
};

export type AdminVendorListProps<T extends AdminVendorRow> = {
  /** From `parseAdminVendorListParams`, given the same `statuses` and `filters`. */
  state: AdminVendorListState;
  /** The current page and the count across all pages. `null` when loading failed. */
  result: { rows: T[]; total: number } | null;
  pageSize?: number;
  path?: string;
  description?: React.ReactNode;
  /** Kit columns, after Vendor and Status. */
  columns?: DataTableColumn<T>[];
  filters?: readonly AdminListFilter[];
  /** `[]` hides the Status filter and column, for a kit with no vendor status. */
  statuses?: readonly VendorActivityStatus[];
  /** A kit section between the header and the list, shown whatever the list shows. */
  children?: React.ReactNode;
  LinkComponent?: AdminLinkComponent;
  FormComponent?: AdminFormComponent;
};

function FilterRow({
  label,
  options,
  current,
  hrefFor,
  LinkComponent,
}: {
  label: string;
  options: readonly { value: string; label: string }[];
  current: string;
  hrefFor: (value: string) => string;
  LinkComponent: AdminLinkComponent;
}) {
  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="w-full text-sm font-medium sm:w-16">{label}</span>
      {[{ value: "", label: "All" }, ...options].map((option) => {
        const active = option.value === current;
        return (
          <AdminLinkButton
            key={option.value}
            href={hrefFor(option.value)}
            LinkComponent={LinkComponent}
            variant={active ? "default" : "outline"}
            aria-current={active ? "true" : undefined}
          >
            {option.label}
          </AdminLinkButton>
        );
      })}
    </nav>
  );
}

type FilterProps = {
  state: AdminVendorListState;
  path: string;
  filters: readonly AdminListFilter[];
  statuses: readonly VendorActivityStatus[];
  LinkComponent: AdminLinkComponent;
  FormComponent: AdminFormComponent;
};

function Filters({ state, path, filters, statuses, LinkComponent, FormComponent }: FilterProps) {
  return (
    // Search and filters share a row where both fit, and wrap where they do not.
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <FormComponent
        key={adminVendorListHref(path, state, {})}
        action={path}
        role="search"
        className="flex w-full gap-2 sm:w-[28rem]"
      >
        <SearchField
          name="q"
          size="lg"
          aria-label="Search vendors"
          placeholder="Search vendors"
          defaultValue={state.q}
          maxLength={ADMIN_QUERY_MAX}
          wrapperClassName="min-w-0 flex-1"
        />
        {state.status && <input type="hidden" name="status" value={state.status} />}
        {Object.entries(state.filters).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <Button type="submit" variant="outline" className="h-11 px-4">
          Search
        </Button>
      </FormComponent>
      {(statuses.length > 0 || filters.length > 0) && (
        <div className="flex max-w-full min-w-0 flex-col gap-3">
          {statuses.length > 0 && (
            <FilterRow
              label="Status"
              options={statuses.map((value) => ({ value, label: ADMIN_VENDOR_STATUSES[value].label }))}
              current={state.status ?? ""}
              hrefFor={(value) =>
                adminVendorListHref(path, state, {
                  status: statuses.find((known) => known === value) ?? null,
                })
              }
              LinkComponent={LinkComponent}
            />
          )}
          {filters.map((filter) => (
            <FilterRow
              key={filter.name}
              label={filter.label}
              options={filter.options}
              current={state.filters[filter.name] ?? ""}
              hrefFor={(value) =>
                adminVendorListHref(path, state, {
                  filters: { ...state.filters, [filter.name]: value },
                })
              }
              LinkComponent={LinkComponent}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function vendorColumns<T extends AdminVendorRow>(
  LinkComponent: AdminLinkComponent,
  extra: DataTableColumn<T>[],
  withStatus: boolean,
): DataTableColumn<T>[] {
  return [
    {
      header: "Vendor",
      className: "bg-card ps-4",
      cell: (row) => (
        <>
          <LinkComponent
            href={row.href}
            className={`${FOCUS_RING} flex min-h-11 min-w-11 items-center font-medium underline decoration-border underline-offset-4 hover:decoration-foreground`}
          >
            {row.name}
          </LinkComponent>
          {row.email ? (
            <span className="block text-xs text-muted-foreground">{row.email}</span>
          ) : null}
        </>
      ),
    },
    ...(withStatus
      ? [
          {
            header: "Status",
            // A two-word status split in two reads as two; a narrow table scrolls instead.
            className: "whitespace-nowrap",
            cell: (row: T) => <AdminVendorStatus status={row.status} />,
          },
        ]
      : []),
    ...extra,
  ];
}

export function AdminVendorList<T extends AdminVendorRow>({
  state,
  result,
  pageSize = ADMIN_PAGE_SIZE,
  path = "/admin/vendors",
  description,
  columns = [],
  filters = [],
  statuses = ADMIN_VENDOR_FILTER_STATUSES,
  children,
  LinkComponent = DefaultAdminLink,
  FormComponent = DefaultAdminForm,
}: AdminVendorListProps<T>): React.ReactElement {
  // Without a status filter on the page, a status in the state would narrow the
  // list invisibly and follow every link.
  const shown = statuses.length > 0 ? state : { ...state, status: null };
  const filtered =
    shown.q !== "" || shown.status !== null || Object.keys(shown.filters).length > 0;

  return (
    <main className={ADMIN_MAIN}>
      <PageHeader title="Vendors" description={description} />
      {hasContent(children) && <div className="mb-6">{children}</div>}
      <AdminListBody
        result={result}
        what="vendors"
        one="vendor"
        many="vendors"
        nothingTitle="No vendors yet"
        noMatchTitle="No vendors match"
        filtered={filtered}
        page={shown.page}
        pageSize={pageSize}
        hrefFor={(page) => adminVendorListHref(path, shown, { page })}
        retryHref={adminVendorListHref(path, shown)}
        clearHref={path}
        LinkComponent={LinkComponent}
        filters={
          <Filters
            state={shown}
            path={path}
            filters={filters}
            statuses={statuses}
            LinkComponent={LinkComponent}
            FormComponent={FormComponent}
          />
        }
        renderRows={(rows) => (
          <div className={cn(GROUP, "overflow-hidden")}>
            <DataTable
              rows={rows}
              columns={vendorColumns(LinkComponent, columns, statuses.length > 0)}
              getRowKey={(row) => row.id}
              caption="Vendors"
              stickyFirstColumn
            />
          </div>
        )}
      />
    </main>
  );
}
