// Loading states for the staff page templates, for a route's `loading.tsx`.
import * as React from "react";

import {
  ADMIN_MAIN,
  ADMIN_OVERVIEW_GRID,
  ADMIN_OVERVIEW_MAIN,
  ADMIN_VENDOR_GRID,
  ADMIN_VENDOR_PANELS,
  AdminStrip,
} from "./admin-page-parts";
import { cn } from "./lib/utils";
import { PageHeader } from "./page-header";
import { GROUP } from "./recipes";
import { DataTableSkeleton, ListSkeleton, StatTileSkeleton } from "./skeletons";
import { Skeleton } from "./ui/skeleton";

function Frame({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className={ADMIN_MAIN} aria-busy="true">
      <PageHeader title={title} />
      <p role="status" className="sr-only">
        Loading
      </p>
      <div className="space-y-4">{children}</div>
    </main>
  );
}

export function AdminOverviewSkeleton(): React.ReactElement {
  const block = (children: React.ReactNode) => (
    <div className="space-y-3">
      <Skeleton className="my-3 h-5 w-32" />
      {children}
    </div>
  );
  return (
    <Frame title="Overview">
      <div className={cn("flex flex-col gap-6", ADMIN_OVERVIEW_GRID)}>
        {block(<ListSkeleton rows={2} />)}
        <div className={ADMIN_OVERVIEW_MAIN}>
          {block(
            <AdminStrip
              label="Key numbers"
              cells={Array.from({ length: 5 }, (_, index) => (
                <StatTileSkeleton key={index} card={false} className="px-4 py-3.5" />
              ))}
            />,
          )}
          {block(<DataTableSkeleton />)}
        </div>
        <div className="flex min-w-0 flex-col gap-6">{block(<ListSkeleton rows={5} />)}</div>
      </div>
    </Frame>
  );
}

export function AdminVendorListSkeleton(): React.ReactElement {
  return (
    <Frame title="Vendors">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <Skeleton className="h-11 w-full sm:w-[28rem]" />
        <Skeleton className="h-11 w-full sm:w-96" />
      </div>
      <DataTableSkeleton />
    </Frame>
  );
}

export function AdminVendorPageSkeleton(): React.ReactElement {
  return (
    <Frame title={<Skeleton className="block h-7 w-48" />}>
      <div className={cn(GROUP, "grid grid-cols-2 gap-4 px-5 py-4 sm:grid-cols-3 lg:grid-cols-6")}>
        {Array.from({ length: 6 }, (_, index) => (
          <StatTileSkeleton key={index} card={false} />
        ))}
      </div>
      <div className={cn("flex flex-col gap-8 pt-4", ADMIN_VENDOR_GRID)}>
        <ListSkeleton rows={1} />
        <div className={ADMIN_VENDOR_PANELS}>
          <ListSkeleton rows={5} />
        </div>
        <ListSkeleton />
      </div>
    </Frame>
  );
}

export function AdminActivityPageSkeleton(): React.ReactElement {
  return (
    <Frame title="Activity">
      <Skeleton className="h-11 w-full" />
      <ListSkeleton />
    </Frame>
  );
}
