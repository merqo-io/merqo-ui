import * as React from "react";
import {
  AdminActionDialog,
  AdminActivityPage,
  AdminActivityPageSkeleton,
  adminAuditEntry,
  AdminVendorList,
  AdminVendorListSkeleton,
  AdminVendorPage,
  AdminVendorPageSkeleton,
  defineAdmin,
  parseAdminActivityParams,
  parseAdminVendorListParams,
  sliceAdminPage,
  type AdminListFilter,
  type AdminVendorRow,
} from "../src";

const admin = defineAdmin({
  kit: "qkit",
  sections: [],
  capabilities: {
    "qkit.booth.pause": { label: "Pause booth", risk: "medium" },
    "qkit.vendor.suspend": { label: "Suspend vendor", risk: "high" },
  },
});

const LONG_NAME = "Ah Seng Traditional Charcoal Teh Tarik and Kopi Peng Stall (Bedok North)";
const LONG_EMAIL = "ahsengtraditionalcharcoaltehtarikandkopipeng@hawkercentre.example.com";

type Row = AdminVendorRow & { plan: string; products: number };
const VENDORS: Row[] = [
  { id: "1", name: LONG_NAME, email: LONG_EMAIL, href: "#v1", status: "attention", plan: "Pro", products: 1204 },
  { id: "2", name: "Mdm Tan Kueh", email: "tan@example.com", href: "#v2", status: "stuck", plan: "Free", products: 12 },
  { id: "3", name: "Raju Prata", href: "#v3", status: "quiet", plan: "Free", products: 4 },
  { id: "4", name: "Lim Fishball Noodle", href: "#v4", status: "new", plan: "Pro", products: 0 },
  { id: "5", name: "Siti Nasi Lemak", href: "#v5", status: null, plan: "Pro", products: 31 },
];
const FILTERS: AdminListFilter[] = [
  { name: "plan", label: "Plan", options: [{ value: "free", label: "Free" }, { value: "pro", label: "Pro" }] },
];

const ACTIVITY = [
  adminAuditEntry({
    id: "a1",
    admin_id: "u1",
    actor: LONG_EMAIL,
    action: "qkit.vendor.suspend",
    target_id: "1",
    target: LONG_NAME,
    detail: { reason: "Repeated payment complaints from customers", outcome: "completed" },
    created_at: "2026-12-20T03:15:00Z",
  }),
  adminAuditEntry({
    id: "a2",
    admin_id: "u1",
    action: "delete_product",
    target_id: "prod-7",
    created_at: "2026-12-19T11:00:00Z",
  }),
];

const noop = async () => {};

function Frame({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <section data-group={name} className="border-t border-border pt-4">
      <h2 className="text-sm text-muted-foreground">{name}</h2>
      {children}
    </section>
  );
}

export function AdminPages() {
  const listState = parseAdminVendorListParams({}, { filters: FILTERS });
  const noMatch = parseAdminVendorListParams({ q: "zzz", status: "healthy" });
  return (
    <>
      <Frame name="Vendor list filled">
        <AdminVendorList
          state={parseAdminVendorListParams({ page: "2" }, { filters: FILTERS })}
          result={{ rows: VENDORS, total: 112 }}
          pageSize={5}
          filters={FILTERS}
          columns={[
            { header: "Plan", cell: (row) => row.plan },
            { header: "Products", cell: (row) => row.products, align: "end" },
          ]}
        />
      </Frame>
      <Frame name="Vendor list minimal">
        <AdminVendorList state={parseAdminVendorListParams({})} result={sliceAdminPage(VENDORS.slice(1, 3), 1)} />
      </Frame>
      <Frame name="Vendor list nothing yet">
        <AdminVendorList state={listState} result={{ rows: [], total: 0 }} />
      </Frame>
      <Frame name="Vendor list no results">
        <AdminVendorList state={noMatch} result={{ rows: [], total: 0 }} />
      </Frame>
      <Frame name="Vendor list failed">
        <AdminVendorList state={listState} result={null} />
      </Frame>
      <Frame name="Vendor page filled">
        <AdminVendorPage
          manifest={admin}
          vendor={{
            name: LONG_NAME,
            email: LONG_EMAIL,
            status: "attention",
            facts: [
              { label: "Plan", value: "Pro", href: "#hub" },
              { label: "Joined", value: "7 Nov 2026" },
              { label: "Booths", value: 2 },
              { label: "Orders this week", value: 318 },
              { label: "Last order", value: "20 Dec 2026, 1:30 am" },
              { label: "Contact", value: LONG_EMAIL },
            ],
            attention: [
              { id: "1", title: "2 payments stuck", detail: "Oldest since 19 Dec 2026", href: "#payments" },
              { id: "2", title: "Printer offline" },
            ],
            activity: ACTIVITY,
          }}
          actions={
            <>
              <AdminActionDialog capability={admin.capabilities["qkit.booth.pause"]} onAction={noop} />
              <AdminActionDialog capability={admin.capabilities["qkit.vendor.suspend"]} onAction={noop} />
            </>
          }
          panels={[{ title: "Booths", content: <p className="text-sm">East Coast and Bedok North</p> }]}
          activityHref="#activity"
        />
      </Frame>
      <Frame name="Vendor page minimal">
        <AdminVendorPage manifest={{ capabilities: {} }} vendor={{ name: "Raju Prata", attention: [], activity: [] }} />
      </Frame>
      <Frame name="Vendor page failed">
        <AdminVendorPage manifest={admin} vendor={null} />
      </Frame>
      <Frame name="Activity filled">
        <AdminActivityPage
          manifest={admin}
          state={parseAdminActivityParams({ from: "2026-12-01" }, admin)}
          result={{ rows: ACTIVITY, total: 100 }}
          pageSize={2}
        />
      </Frame>
      <Frame name="Activity one vendor">
        <AdminActivityPage
          manifest={admin}
          state={parseAdminActivityParams({ vendor: LONG_EMAIL }, admin, { vendorFilter: true })}
          vendorName={LONG_NAME}
          result={{ rows: ACTIVITY.map((entry) => ({ ...entry, targetHref: "#target" })), total: ACTIVITY.length }}
        />
      </Frame>
      <Frame name="Activity unusable vendor">
        <AdminActivityPage
          manifest={admin}
          state={parseAdminActivityParams({ vendor: "x".repeat(300) }, admin, { vendorFilter: true })}
          result={{ rows: [], total: 0 }}
        />
      </Frame>
      <Frame name="Vendor list without status">
        <AdminVendorList
          state={parseAdminVendorListParams({}, { statuses: [] })}
          statuses={[]}
          result={sliceAdminPage(VENDORS, 1)}
          columns={[{ header: "Plan", cell: (row) => row.plan }]}
        >
          <section className="rounded-xl border border-border bg-card p-4 text-sm">
            <h2 className="font-medium">Grant a kit</h2>
            <p className="wrap-anywhere text-muted-foreground">A section the kit adds above its list, for {LONG_EMAIL}.</p>
          </section>
        </AdminVendorList>
      </Frame>
      <Frame name="Activity nothing yet">
        <AdminActivityPage manifest={{ capabilities: {} }} state={parseAdminActivityParams({}, admin)} result={{ rows: [], total: 0 }} />
      </Frame>
      <Frame name="Activity no results">
        <AdminActivityPage
          manifest={{ capabilities: {} }}
          state={parseAdminActivityParams({ to: "2026-01-01" }, admin)}
          result={{ rows: [], total: 0 }}
        />
      </Frame>
      <Frame name="Activity failed">
        <AdminActivityPage manifest={admin} state={parseAdminActivityParams({}, admin)} result={null} />
      </Frame>
      <Frame name="Admin loading">
        <AdminVendorListSkeleton />
        <AdminVendorPageSkeleton />
        <AdminActivityPageSkeleton />
      </Frame>
    </>
  );
}
