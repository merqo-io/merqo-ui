// Whole staff pages at full width, one per URL, for checking the layout:
// ?admin=overview|vendor|vendors, with &metrics=1..8, &attention=none, &panels=none
// and &status=none for a kit with no vendor status.
import * as React from "react";
import {
  AdminOverview,
  AdminShell,
  adminAuditEntry,
  AdminVendorList,
  AdminVendorPage,
  DataTable,
  parseAdminVendorListParams,
  type AdminVendorRow,
} from "../src";

const METRICS = [
  { label: "Vendors", value: "3", detail: "2 Free, 1 Pro", href: "#vendors" },
  { label: "Transactions", value: "148", detail: "All time" },
  { label: "Confirmed, 7 days", value: "31", detail: "Up 12% on the 7 days before" },
  { label: "Confirmed volume, 30 days", value: "$2,140", detail: "Up 8% on the 30 days before" },
  { label: "Refunds, 30 days", value: "4", detail: "$61.00" },
  { label: "Active booths", value: "7" },
  { label: "Payment methods set up", value: "2" },
  { label: "Orders, today", value: "1,284" },
];

const VENDORS: AdminVendorRow[] = [
  { id: "1", name: "Lumen Bakes", email: "lumen@example.com", href: "#1", status: "attention" },
  { id: "2", name: "Kopi Corner", email: "kopi@example.com", href: "#2", status: "stuck" },
  { id: "3", name: "Clay and Co", email: "clay@example.com", href: "#3", status: "healthy" },
];

const ACTIVITY = ["Recorded refund", "Recorded refund", "Provisioned vendor"].map((action, index) =>
  adminAuditEntry({
    id: String(index),
    admin_id: "u1",
    // One ordinary staff address and two with a very long local part.
    actor: index === 1
      ? "firstname.lastname@merqo.example.com"
      : "ahsengtraditionalcharcoalteh.operations@hawkercentre.example.com",
    action,
    target_id: "1",
    target: "Lumen Bakes",
    detail: {},
    created_at: `2026-12-2${7 - index}T06:14:00Z`,
  }),
);

function Payments() {
  const rows = Array.from({ length: 10 }, (_, index) => ({ id: String(index), amount: `$${18 + index}.50` }));
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <DataTable
        rows={rows}
        caption="Recent payments"
        stickyFirstColumn
        getRowKey={(row) => row.id}
        columns={[
          { header: "Vendor", className: "bg-card ps-4", cell: () => "Lumen Bakes" },
          { header: "Kit", cell: () => "qkit" },
          { header: "Status", cell: () => "Confirmed" },
          { header: "Amount", cell: (row) => row.amount, align: "end" },
          { header: "When", cell: () => "27 Dec, 2:14 pm", align: "end" },
        ]}
      />
    </div>
  );
}

function VendorView({ panels, status }: { panels: boolean; status: boolean }) {
  return (
    <AdminVendorPage
      manifest={{ capabilities: {} }}
      activityHref="#activity"
      vendor={{
        name: "Lumen Bakes",
        email: "lumen.bakes.accounts.department@hawkercentre.example.com",
        status: status ? "attention" : undefined,
        facts: [
          { label: "Payment method", value: "PayNow, Lumen Bakes Pte Ltd" },
          { label: "Plan", value: "Free", href: "#hub" },
          { label: "Joined", value: "3 Nov 2026" },
          { label: "Confirmed payments", value: "112 in total, 26 in the last 30 days" },
          { label: "Refunds, last 30 days", value: "4" },
          { label: "Last confirmed payment", value: "27 Dec, 2:14 pm" },
        ],
        attention: [{ id: "1", title: "4 refunds in the last 30 days. 3 or more needs a look." }],
        activity: ACTIVITY,
      }}
      panels={panels ? [{ title: "Recent payments", content: <Payments /> }] : []}
    />
  );
}

function VendorsView() {
  return (
    <AdminVendorList
      state={parseAdminVendorListParams({})}
      result={{ rows: VENDORS, total: 3 }}
      description="Most urgent first. Search by email, stall name, payee name or ID."
      columns={[
        { header: "Why", cell: () => "4 refunds in the last 30 days" },
        { header: "Payee", cell: () => "Lumen Bakes Pte Ltd" },
        { header: "Refunds, 30 days", cell: () => "4", align: "end" },
      ]}
    />
  );
}

const ATTENTION = [
  {
    id: "1",
    title: "Lumen Bakes",
    href: "#1",
    status: "attention" as const,
    detail: "4 refunds in the last 30 days. 3 or more needs a look.",
  },
  {
    id: "2",
    title: "Kopi Corner",
    href: "#2",
    status: "stuck" as const,
    detail: "No confirmed payment yet, 9 days after setting up payments.",
  },
];

const SHORTCUTS = [
  {
    title: "Vendors by status",
    items: ["Needs attention", "Stuck", "Quiet", "New", "Healthy"].map((label, index) => ({
      label,
      value: index % 2,
      href: `#${index}`,
    })),
  },
  {
    title: "Security, last 24 hours",
    items: [
      { label: "Failed sign-ins", value: 0 },
      { label: "Rate-limited kits", value: 0 },
    ],
  },
];

function Page({ view, query }: { view: string; query: URLSearchParams }) {
  if (view === "vendor") {
    return (
      <VendorView panels={query.get("panels") !== "none"} status={query.get("status") !== "none"} />
    );
  }
  if (view === "vendors") return <VendorsView />;
  return (
    <AdminOverview
      attention={query.get("attention") === "none" ? [] : ATTENTION}
      metrics={METRICS.slice(0, Number(query.get("metrics") ?? 5))}
      activity={{ content: <Payments /> }}
      shortcuts={SHORTCUTS}
    />
  );
}

export function AdminDensity() {
  const query = new URLSearchParams(window.location.search);
  const view = query.get("admin") ?? "overview";
  return (
    <AdminShell
      wordmark={<span className="text-xl font-bold">PayKit</span>}
      tabs={[
        { href: "/admin", label: "Overview" },
        { href: "/admin/vendors", label: "Vendors" },
        { href: "/admin/activity", label: "Activity" },
      ]}
      pathname={view === "overview" ? "/admin" : "/admin/vendors"}
      actions={
        <button type="button" className="min-h-11 px-3 text-sm font-semibold text-muted-foreground">
          Sign out
        </button>
      }
    >
      <Page view={view} query={query} />
    </AdminShell>
  );
}
