// Loading states for the staff page templates, for a route's `loading.tsx`.
import * as React from "react";

import { ADMIN_MAIN } from "./admin-page-parts";
import { PageHeader } from "./page-header";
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

export function AdminVendorListSkeleton(): React.ReactElement {
  return (
    <Frame title="Vendors">
      <Skeleton className="h-11 w-full sm:max-w-sm" />
      <DataTableSkeleton />
    </Frame>
  );
}

export function AdminVendorPageSkeleton(): React.ReactElement {
  return (
    <Frame title={<Skeleton className="block h-7 w-48" />}>
      <StatTileSkeleton />
      <ListSkeleton />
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
