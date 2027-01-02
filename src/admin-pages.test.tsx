import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AdminActivityPage } from "./admin-activity-page";
import { parseAdminActivityParams, parseAdminVendorListParams, sliceAdminPage } from "./admin-list-params";
import { defineAdmin } from "./admin-manifest";
import {
  AdminActivityPageSkeleton,
  AdminOverviewSkeleton,
  AdminVendorListSkeleton,
  AdminVendorPageSkeleton,
} from "./admin-page-skeletons";
import { AdminVendorList, type AdminVendorListProps, type AdminVendorRow } from "./admin-vendor-list";
import { AdminVendorPage, type AdminVendorDetail } from "./admin-vendor-page";

const admin = defineAdmin({
  kit: "loopkit",
  sections: [],
  capabilities: { "loopkit.card.remove": { label: "Remove card", risk: "severe" } },
});
const none = { capabilities: {} };

const VENDORS: AdminVendorRow[] = [
  { id: "1", name: "Kopi Stall", href: "/admin/vendors/1", status: "attention", email: "kopi@example.com" },
  { id: "2", name: "Teh Stall", href: "/admin/vendors/2", status: null },
];

function list(props: Partial<AdminVendorListProps<AdminVendorRow>> = {}, params: Record<string, string> = {}) {
  return render(
    <AdminVendorList state={parseAdminVendorListParams(params, props)} result={{ rows: VENDORS, total: 2 }} {...props} />,
  );
}

const link = (name: string | RegExp) => screen.getByRole("link", { name });
const queryLink = (name: string | RegExp) => screen.queryByRole("link", { name });

describe("AdminVendorList", () => {
  it("shows the names as links, the status in words and the count", () => {
    list();
    expect(link("Kopi Stall")).toHaveAttribute("href", "/admin/vendors/1");
    expect(link("Kopi Stall")).toHaveClass("min-h-11");
    const table = screen.getByRole("table");
    expect(within(table).getByText("Needs attention")).toBeInTheDocument();
    expect(within(table).getByText("No status")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("2 vendors");
    expect(screen.getByRole("cell", { name: /Kopi Stall/ })).toHaveClass("sticky", "bg-card");
    expect(queryLink("Clear filters")).toBeNull();
  });

  it("opens a vendor by touch through the kit's link component", async () => {
    const onOpen = vi.fn();
    const Link = ({ href, ...props }: React.ComponentProps<"a"> & { href: string }) => (
      <a
        {...props}
        href={href}
        onClick={(event) => {
          event.preventDefault();
          onOpen(href);
        }}
      />
    );
    list({ LinkComponent: Link });
    await userEvent.setup().pointer({ keys: "[TouchA]", target: link("Teh Stall") });
    expect(onOpen).toHaveBeenCalledWith("/admin/vendors/2");
  });

  it("filters with links and a GET form that keeps the other filters and drops the page", () => {
    const filters = [{ name: "plan", label: "Plan", options: [{ value: "pro", label: "Pro" }] }];
    list({ filters }, { q: "stall", status: "stuck", plan: "pro", page: "1" });
    const form = screen.getByRole("search");
    expect(form).toHaveAttribute("method", "get");
    expect(form).toHaveAttribute("action", "/admin/vendors");
    expect(Object.fromEntries(new FormData(form as HTMLFormElement))).toEqual({ q: "stall", status: "stuck", plan: "pro" });
    const status = screen.getByRole("navigation", { name: "Status" });
    expect(within(status).getByRole("link", { name: "Stuck" })).toHaveAttribute("aria-current", "true");
    expect(within(status).getByRole("link", { name: "Healthy" })).toHaveAttribute("href", "/admin/vendors?q=stall&status=healthy&plan=pro");
    expect(within(status).queryByRole("link", { name: "Expiring" })).toBeNull();
    expect(within(screen.getByRole("navigation", { name: "Plan" })).getByRole("link", { name: "All" })).toHaveAttribute(
      "href",
      "/admin/vendors?q=stall&status=stuck",
    );
    expect(link("Clear filters")).toHaveAttribute("href", "/admin/vendors");
  });

  it("adds kit columns after Vendor and Status", () => {
    list({ columns: [{ header: "Products", cell: () => 3 }] });
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Vendor", "Status", "Products"]);
  });

  it("pages with links", () => {
    list({ ...{ pageSize: 2 }, result: { rows: VENDORS, total: 7 } }, { page: "2", q: "s" });
    expect(screen.getByRole("status")).toHaveTextContent("3 to 4 of 7 vendors");
    expect(link("Previous page")).toHaveAttribute("href", "/admin/vendors?q=s");
    expect(link("Next page")).toHaveAttribute("href", "/admin/vendors?q=s&page=3");
    expect(screen.getByText("Page 2 of 4")).toBeInTheDocument();
  });

  it("disables the pager at the ends", () => {
    list({ pageSize: 2, result: { rows: VENDORS, total: 3 } });
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
  });

  it("offers the last page when the page is past the end", () => {
    list({ pageSize: 2, result: sliceAdminPage(VENDORS, 9, 2) }, { page: "9" });
    expect(screen.getByText("That page is empty")).toBeInTheDocument();
    expect(link("Go to the last page")).toHaveAttribute("href", "/admin/vendors");
    expect(screen.queryByRole("navigation", { name: "Pagination" })).toBeNull();
  });

  it("tells nothing yet, no results and failed apart", () => {
    const empty = { rows: [], total: 0 };
    const first = list({ result: empty });
    expect(screen.getByText("No vendors yet")).toBeInTheDocument();
    expect(screen.queryByRole("search")).toBeNull();
    first.unmount();

    const second = list({ result: empty }, { q: "zzz" });
    expect(screen.getByText("No vendors match")).toBeInTheDocument();
    expect(screen.getByRole("search")).toBeInTheDocument();
    expect(link("Clear filters")).toHaveAttribute("href", "/admin/vendors");
    second.unmount();

    list({ result: null }, { q: "zzz", page: "2" });
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load vendors.");
    expect(link("Try again")).toHaveAttribute("href", "/admin/vendors?q=zzz&page=2");
  });
});

const VENDOR = {
  name: "Kopi Stall",
  email: "kopi@example.com",
  status: "stuck",
  facts: [{ label: "Plan", value: "Pro", href: "https://hub.example/plans" }],
  attention: [{ id: "a", title: "Payment stuck", detail: "Since Monday", href: "/admin/payments/a" }],
  activity: [{ id: "1", actor: "staff", action: "loopkit.card.remove", createdAt: "2026-12-01T00:00:00Z" }],
} satisfies AdminVendorDetail;

const headings = () => screen.getAllByRole("heading").map((h) => h.textContent);

describe("AdminVendorPage", () => {
  it("keeps the standard order, with kit panels before recent activity", () => {
    render(
      <AdminVendorPage
        manifest={admin}
        vendor={VENDOR}
        actions={<button>Remove card</button>}
        panels={[{ title: "Booths", content: "Two booths" }]}
        activityHref="/admin/activity"
      />,
    );
    expect(headings()).toEqual(["Kopi Stall", "Actions", "Needs attention", "Booths", "Recent activity"]);
    expect(screen.getByText("Stuck")).toBeInTheDocument();
    expect(link("All vendors")).toHaveAttribute("href", "/admin/vendors");
    expect(link("Pro")).toHaveAttribute("href", "https://hub.example/plans");
    expect(link("Payment stuck")).toHaveAttribute("href", "/admin/payments/a");
    expect(link("All activity")).toHaveAttribute("href", "/admin/activity");
    expect(screen.getByText("Remove card", { selector: "span" })).toBeInTheDocument();
  });

  it("looks complete with every optional part absent", () => {
    const { container } = render(
      <AdminVendorPage
        manifest={none}
        vendor={{ name: "Teh Stall", attention: [], activity: [] }}
        actions={false}
      />,
    );
    expect(headings()).toEqual(["Teh Stall", "Needs attention", "Recent activity"]);
    expect(screen.queryByText("No status")).toBeNull();
    // Nothing under the name, so no empty line holds its place.
    expect(screen.getByRole("heading", { level: 1 }).nextElementSibling).toBeNull();
    expect(screen.getByText("Nothing needs attention.")).toBeInTheDocument();
    expect(screen.getByText("No activity recorded yet.")).toBeInTheDocument();
    expect(container.querySelector("dl")).toBeNull();
  });

  it.each([
    ["an empty fragment", <></>],
    ["a fragment of nothing", <>{false}{null}</>],
    ["nested nothing", [<React.Fragment key="a">{[undefined, ""]}<>{false}</></React.Fragment>]],
  ])("leaves out a section holding only %s", (_, nothing) => {
    render(
      <AdminVendorPage
        manifest={none}
        vendor={VENDOR}
        actions={nothing}
        panels={[{ title: "Booths", content: nothing }]}
      />,
    );
    expect(headings()).toEqual(["Kopi Stall", "Needs attention", "Recent activity"]);
  });

  it("keeps a section whose fragment holds something", () => {
    render(<AdminVendorPage manifest={none} vendor={VENDOR} actions={<>{false}<>{0}</></>} />);
    expect(headings()).toContain("Actions");
  });

  it("labels legacy actions in recent activity", () => {
    const activity = [{ ...VENDOR.activity[0], action: "set_pricing" }];
    render(
      <AdminVendorPage
        manifest={none}
        legacyActions={[{ name: "set_pricing", label: "Changed prices" }]}
        vendor={{ ...VENDOR, activity }}
      />,
    );
    expect(screen.getByText("Changed prices")).toBeInTheDocument();
  });

  it("shows the first six key facts and warns", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const facts = Array.from({ length: 8 }, (_, i) => ({ label: `Fact ${i}`, value: i }));
    const { container } = render(<AdminVendorPage manifest={none} vendor={{ ...VENDOR, facts }} />);
    expect(container.querySelectorAll("dt")).toHaveLength(6);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("8 were given"));
    warn.mockRestore();
  });

  it("says when it failed to load, with a retry", () => {
    render(<AdminVendorPage manifest={none} vendor={null} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load this vendor.");
    expect(link("Try again")).toHaveAttribute("href", "?");
  });
});

describe("AdminActivityPage", () => {
  const rows = VENDOR.activity.map((entry) => ({ ...entry, target: "Kopi Stall", reason: "Asked" }));
  const page = (params: Record<string, string>, result: { rows: typeof rows; total: number } | null, manifest = admin) =>
    render(<AdminActivityPage manifest={manifest} state={parseAdminActivityParams(params, manifest)} result={result} />);

  it("shows who, what, which vendor, when and why", () => {
    page({}, { rows, total: 1 });
    for (const text of ["staff", "Kopi Stall", "Reason: Asked", "1 Dec 2026, 8:00 am", "1 entry"]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    expect(screen.getAllByText("Vendor").length).toBeGreaterThan(0);
  });

  it("filters by action and date in a GET form", () => {
    page({ action: "loopkit.card.remove", from: "2026-12-01", page: "3" }, { rows, total: 90 });
    const form = screen.getByRole("form", { name: "Filter activity" });
    expect(Object.fromEntries(new FormData(form as HTMLFormElement))).toEqual({
      action: "loopkit.card.remove",
      from: "2026-12-01",
      to: "",
    });
    expect(link("Clear filters")).toHaveAttribute("href", "/admin/activity");
    expect(link("Next page")).toHaveAttribute("href", "/admin/activity?action=loopkit.card.remove&from=2026-12-01&page=4");
  });

  it("filters and labels legacy actions, a manifest capability winning", () => {
    const legacyActions = [
      { name: "set_pricing", label: "Changed prices" },
      { name: "loopkit.card.remove", label: "Old removal" },
    ];
    render(
      <AdminActivityPage
        manifest={admin}
        legacyActions={legacyActions}
        state={parseAdminActivityParams({ action: "set_pricing" }, admin, { legacyActions })}
        result={{ rows: [...rows, { ...rows[0], id: "2", action: "set_pricing" }], total: 2 }}
      />,
    );
    const options = within(screen.getByRole("combobox")).getAllByRole("option");
    expect(options.map((o) => o.textContent)).toEqual(["All actions", "Remove card", "Changed prices"]);
    expect(screen.getByRole("combobox")).toHaveValue("set_pricing");
    expect(screen.queryByText("Old removal")).toBeNull();
    expect(screen.getAllByText("Changed prices")).toHaveLength(2);
  });

  it("shows the action filter for legacy actions alone", () => {
    const legacyActions = [{ name: "set_pricing", label: "Changed prices" }];
    render(
      <AdminActivityPage
        manifest={none}
        legacyActions={legacyActions}
        state={parseAdminActivityParams({}, none, { legacyActions })}
        result={{ rows, total: 1 }}
      />,
    );
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });

  it("has no action filter for a kit with no staff actions", () => {
    page({}, { rows, total: 1 }, none as typeof admin);
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("tells nothing yet, no results and failed apart", () => {
    const first = page({}, { rows: [], total: 0 });
    expect(screen.getByText("No activity yet")).toBeInTheDocument();
    expect(screen.queryByRole("form")).toBeNull();
    first.unmount();
    const second = page({ to: "2026-01-01" }, { rows: [], total: 0 });
    expect(screen.getByText("No activity matches")).toBeInTheDocument();
    second.unmount();
    page({ from: "2026-01-01" }, null);
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load activity.");
    expect(link("Try again")).toHaveAttribute("href", "/admin/activity?from=2026-01-01");
  });
});

describe("admin templates on a wide page", () => {
  const facts = (count: number) =>
    Array.from({ length: count }, (_, index) => ({ label: `Fact ${index + 1}`, value: index }));
  const page = (props: { facts?: number; panels?: { title: string; content: React.ReactNode }[] }) =>
    render(
      <AdminVendorPage
        manifest={none}
        vendor={{ name: "Kopi Stall", attention: [], activity: [], facts: facts(props.facts ?? 0) }}
        panels={props.panels}
      />,
    );

  it("puts kit panels beside attention and activity from xl, keeping the DOM order", () => {
    page({ panels: [{ title: "Booths", content: "two" }] });
    const attention = screen.getByRole("region", { name: "Needs attention" });
    expect(attention.parentElement).toHaveClass("xl:grid", "xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]", "xl:grid-rows-[auto_1fr]");
    expect(screen.getByRole("region", { name: "Booths" }).parentElement).toHaveClass("xl:col-start-2", "xl:row-span-2");
    expect(attention).toHaveClass("min-w-0");
    expect(screen.getByRole("region", { name: "Recent activity" })).toHaveClass("min-w-0");
  });

  it.each([undefined, [{ title: "Booths", content: null }]])("leaves no blank half without panels %#", (panels) => {
    page({ panels });
    expect(screen.getByRole("region", { name: "Needs attention" }).parentElement!.className).not.toContain("xl:grid");
  });

  it("loads in the same columns, the panels beside two blocks", () => {
    render(<AdminVendorPageSkeleton />);
    const grid = screen.getByRole("main").querySelector(".xl\\:grid")!;
    expect(grid).toHaveClass("xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]", "xl:grid-rows-[auto_1fr]");
    expect(grid.children).toHaveLength(3);
    expect(grid.children[1]).toHaveClass("xl:col-start-2", "xl:row-span-2");
  });

  it.each([
    [1, "grid-cols-1", ""],
    [2, "grid-cols-2", ""],
    [3, "grid-cols-2 sm:grid-cols-3", "col-span-2 sm:col-span-1"],
    [4, "grid-cols-2 lg:grid-cols-4", ""],
    [5, "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5", "col-span-2 lg:col-span-1"],
    [6, "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6", ""],
  ])("lays out %i facts with no lone cell", (count, columns, first) => {
    page({ facts: count });
    const list = screen.getByText("Fact 1").closest("dl")!;
    expect(list).toHaveClass(...columns.split(" "));
    const spans = list.firstElementChild!.className.split(" ").filter((c) => c.includes("col-span"));
    expect(spans.join(" ")).toBe(first);
  });

  it("lets search and filters share a row", () => {
    list();
    expect(screen.getByRole("search")).toHaveClass("w-full", "sm:w-[28rem]");
    expect(screen.getByRole("search").parentElement).toHaveClass("flex-wrap", "justify-between");
  });
});

describe("admin page skeletons", () => {
  it.each([AdminOverviewSkeleton, AdminVendorListSkeleton, AdminVendorPageSkeleton, AdminActivityPageSkeleton])("announces loading", (Loading) => {
    render(<Loading />);
    expect(screen.getAllByText(/^Loading/).length).toBeGreaterThan(0);
  });
});

describe("AdminActivityPage vendor filter", () => {
  const rows = VENDOR.activity;
  const page = (
    params: Record<string, string>,
    props: Partial<React.ComponentProps<typeof AdminActivityPage>> = {},
  ) =>
    render(
      <AdminActivityPage
        manifest={admin}
        state={parseAdminActivityParams(params, admin, { vendorFilter: true })}
        result={{ rows, total: 90 }}
        {...props}
      />,
    );
  const banner = () => screen.getByText(/^Vendor:/);

  it("names the vendor, falling back to the raw value and then Not recognised", () => {
    const first = page({ vendor: "v-1" }, { vendorName: "Kopi Stall" });
    expect(banner()).toHaveTextContent("Vendor: Kopi Stall");
    expect(banner()).toHaveClass("wrap-anywhere", "min-w-0");
    first.unmount();
    const second = page({ vendor: "v-1" }, { vendorName: null });
    expect(banner()).toHaveTextContent("Vendor: v-1");
    second.unmount();
    page({ vendor: "a".repeat(255) });
    expect(banner()).toHaveTextContent("Vendor: Not recognised");
  });

  it("says Not recognised for the sentinel, whatever name is passed", () => {
    page({ vendor: "!unrecognised" }, { vendorName: "Kopi Stall" });
    expect(banner()).toHaveTextContent("Vendor: Not recognised");
  });

  it.each(["", "   "])("treats a hand-built blank vendor %j as unrecognised", (vendor) => {
    page({}, { state: { action: null, from: null, to: null, page: 1, vendor }, result: { rows: [], total: 0 } });
    expect(banner()).toHaveTextContent("Vendor: Not recognised");
    expect(screen.getByText("No activity matches")).toBeInTheDocument();
    const form = screen.getByRole("form", { name: "Filter activity" });
    expect(new FormData(form as HTMLFormElement).get("vendor")).toBe("!unrecognised");
  });

  it("shows nothing about a vendor without one", () => {
    page({}, { vendorName: "Kopi Stall" });
    expect(screen.queryByText(/^Vendor:/)).toBeNull();
    expect(queryLink("Show all vendors")).toBeNull();
  });

  it("offers all vendors, keeping the other filters and dropping the page", () => {
    page({ vendor: "v-1", from: "2026-12-01", page: "3" });
    expect(link("Show all vendors")).toHaveAttribute("href", "/admin/activity?from=2026-12-01");
    expect(link("Show all vendors")).toHaveClass("h-11");
    expect(link("Next page")).toHaveAttribute("href", "/admin/activity?from=2026-12-01&vendor=v-1&page=4");
  });

  it("carries the vendor through the filter form", () => {
    page({ vendor: "v-1" });
    const form = screen.getByRole("form", { name: "Filter activity" });
    expect(new FormData(form as HTMLFormElement).get("vendor")).toBe("v-1");
  });

  it("keeps an unusable vendor unusable through the form and paging", () => {
    page({ vendor: "a".repeat(255) });
    const reparsed = (vendor: string) => parseAdminActivityParams({ vendor }, admin, { vendorFilter: true }).vendor;
    const form = screen.getByRole("form", { name: "Filter activity" });
    expect(reparsed(String(new FormData(form as HTMLFormElement).get("vendor")))).toBe("!unrecognised");
    const next = new URL(link("Next page").getAttribute("href")!, "https://kit.test");
    expect(reparsed(next.searchParams.get("vendor")!)).toBe("!unrecognised");
  });

  it("counts an unusable vendor as filtered", () => {
    page({ vendor: "a\u0000" }, { result: { rows: [], total: 0 } });
    expect(screen.getByText("No activity matches")).toBeInTheDocument();
    expect(screen.queryByText("No activity yet")).toBeNull();
  });

  it("still names the vendor when loading failed", () => {
    page({ vendor: "v-1" }, { result: null });
    expect(banner()).toHaveTextContent("Vendor: v-1");
    expect(link("Show all vendors")).toBeInTheDocument();
  });
});

describe("admin template additions", () => {
  const linked = [{ ...VENDOR.activity[0], target: "Booth 7", targetHref: "/admin/booths/7" }];
  const Link = ({ href, ...props }: React.ComponentProps<"a"> & { href: string }) => (
    <a {...props} href={href} data-kit-link="" />
  );

  it("passes the kit's link component to linked targets on the activity and vendor pages", () => {
    const first = render(
      <AdminActivityPage
        manifest={admin}
        state={parseAdminActivityParams({}, admin)}
        result={{ rows: linked, total: 1 }}
        LinkComponent={Link}
      />,
    );
    expect(link("Booth 7")).toHaveAttribute("data-kit-link");
    first.unmount();
    render(<AdminVendorPage manifest={admin} vendor={{ ...VENDOR, activity: linked }} LinkComponent={Link} />);
    expect(link("Booth 7")).toHaveAttribute("data-kit-link");
  });

  it("renames the activity target column", () => {
    render(
      <AdminActivityPage
        manifest={admin}
        state={parseAdminActivityParams({}, admin)}
        result={{ rows: linked, total: 1 }}
        targetLabel="Printer"
      />,
    );
    expect(screen.getAllByText("Printer").length).toBeGreaterThan(0);
    expect(screen.queryByText("Vendor")).toBeNull();
  });

  it("hides the Status filter and column for an empty status list", () => {
    list({ statuses: [] });
    expect(screen.queryByRole("navigation", { name: "Status" })).toBeNull();
    expect(screen.queryByRole("columnheader", { name: "Status" })).toBeNull();
    expect(screen.queryByText("No status")).toBeNull();
    expect(screen.getByRole("columnheader", { name: "Vendor" })).toBeInTheDocument();
    const form = screen.getByRole("search");
    expect(form.parentElement!.children).toHaveLength(1);
  });

  it("keeps no invisible status filter when the status list is empty", () => {
    render(
      <AdminVendorList
        state={{ q: "", status: "stuck", page: 2, filters: {} }}
        statuses={[]}
        result={{ rows: VENDORS, total: 60 }}
      />,
    );
    expect(queryLink("Clear filters")).toBeNull();
    const form = screen.getByRole("search") as HTMLFormElement;
    expect(new FormData(form).has("status")).toBe(false);
    expect(link("Next page")).toHaveAttribute("href", "/admin/vendors?page=3");
    expect(link("Previous page")).toHaveAttribute("href", "/admin/vendors");
  });

  it("puts a kit section between the header and the list, whatever the list shows", () => {
    for (const result of [{ rows: VENDORS, total: 2 }, { rows: [], total: 0 }, null]) {
      const view = list({ result, children: <p>Grant a kit</p> });
      const section = screen.getByText("Grant a kit");
      const heading = screen.getByRole("heading", { name: "Vendors" });
      expect(heading.compareDocumentPosition(section)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      const below = result === null ? screen.getByRole("alert") : (screen.queryByRole("search") ?? screen.getByText("No vendors yet"));
      expect(section.compareDocumentPosition(below)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      view.unmount();
    }
  });

  it("adds no wrapper for an empty kit section", () => {
    const bare = list().container.innerHTML;
    expect(list({ children: false }).container.innerHTML).toBe(bare);
  });
});

describe("admin fixes from the kits", () => {
  const page = (vendor: Partial<AdminVendorDetail>) =>
    render(
      <AdminVendorPage
        manifest={none}
        vendor={{ name: "Teh Stall", attention: [], activity: [], ...vendor }}
      />,
    );

  it("keeps a status badge on one line in the vendor list", () => {
    list();
    const cell = within(screen.getByRole("table")).getByText("Needs attention").closest("td");
    expect(cell).toHaveClass("whitespace-nowrap");
  });

  it("says No status for a vendor whose status is null", () => {
    page({ status: null });
    expect(screen.getByText("No status")).toBeInTheDocument();
  });

  it("shows no status where the kit passes none", () => {
    page({ email: "teh@example.com" });
    expect(screen.queryByText("No status")).toBeNull();
    expect(screen.getByText("teh@example.com").parentElement!.children).toHaveLength(1);
  });

  it("lines a linked key fact up with a plain one and keeps its touch size", () => {
    page({ facts: [{ label: "Plan", value: "Free", href: "/plans" }] });
    // The pseudo-element makes the 44px target, so the focus ring hugs the value and not the label.
    const link = screen.getByRole("link", { name: "Free" });
    expect(link).toHaveClass("relative", "inline-block", "min-w-11", "after:absolute", "after:-inset-y-3");
    expect(link).not.toHaveClass("-my-3", "py-3", "min-h-11");
  });
});

describe("AdminVendorPage wide panels", () => {
  const panels = [
    { title: "Kits", content: "one" },
    { title: "Dropped", content: null },
    { title: "Payments", content: "two" },
  ];
  const view = (props: Partial<React.ComponentProps<typeof AdminVendorPage>> = {}) =>
    render(<AdminVendorPage manifest={none} vendor={VENDOR} panels={panels} {...props} />);
  const region = (name: string) => screen.getByRole("region", { name });

  it("leaves the markup as it was unless a kit opts in", () => {
    const first = view();
    const markup = first.container.innerHTML;
    first.unmount();
    expect(view({ panelsLayout: "side" }).container.innerHTML).toBe(markup);
    expect(markup).not.toContain("contents");
    expect(view({ firstColumnPanels: 1 }).container.innerHTML).toBe(markup);
  });

  const many = ["One", "Two", "Three", "Four", "Five"].map((title) => ({ title, content: title }));
  const wrapper = (name: string) => region(name).parentElement!.parentElement!;
  const columnsOf = () =>
    [...wrapper("One").children].map((column) =>
      [...column.children].map((section) => section.getAttribute("aria-label")),
    );

  it("runs attention, two columns of panels, then activity across the page from xl", () => {
    view({ panelsLayout: "wide", panels: many });
    expect(wrapper("One").parentElement!.className).not.toContain("xl:grid");
    expect(wrapper("One")).toHaveClass(
      "flex",
      "flex-col",
      "gap-8",
      "xl:grid",
      "xl:grid-cols-2",
      "xl:items-start",
      "xl:gap-x-6",
    );
    // `contents` below xl, so the panels stack as if the columns were not there.
    for (const column of wrapper("One").children) {
      expect(column).toHaveClass("contents", "xl:flex", "xl:flex-col", "xl:gap-8", "xl:min-w-0");
    }
    for (const { title } of many) expect(region(title)).toHaveClass("mt-0");
  });

  it("puts the first half, rounded up, in the first column", () => {
    view({ panelsLayout: "wide", panels: many });
    expect(columnsOf()).toEqual([["One", "Two", "Three"], ["Four", "Five"]]);
  });

  it("splits where firstColumnPanels says", () => {
    view({ panelsLayout: "wide", panels: many, firstColumnPanels: 1 });
    expect(columnsOf()).toEqual([["One"], ["Two", "Three", "Four", "Five"]]);
  });

  it("counts the split before empty panels are dropped", () => {
    const gaps = many.map((panel) => (panel.title === "Two" ? { ...panel, content: null } : panel));
    view({ panelsLayout: "wide", panels: gaps });
    expect(columnsOf()).toEqual([["One", "Three"], ["Four", "Five"]]);
  });

  it.each(["side", "wide"] as const)("keeps the order and drops empty panels, %s", (panelsLayout) => {
    view({ panelsLayout });
    expect(headings()).toEqual(["Kopi Stall", "Needs attention", "Kits", "Payments", "Recent activity"]);
  });

  it.each([
    ["there is one panel", [panels[0]], undefined],
    ["the second column is empty", [panels[0], panels[2], panels[1]], 2],
    ["the first column is empty", [panels[1], panels[0], panels[2]], 1],
    ["nothing goes in the first column", [panels[0], panels[2]], 0],
  ])("gives the panels the full width when %s", (_, given, firstColumnPanels) => {
    view({ panelsLayout: "wide", panels: given, firstColumnPanels });
    expect(wrapper("Kits").className).not.toContain("xl:");
    for (const column of wrapper("Kits").children) expect(column.className).toBe("contents");
    expect(wrapper("Kits").parentElement!.className).not.toContain("xl:grid");
  });

  it("says when only recent activity failed to load", () => {
    view({
      vendor: { ...VENDOR, activity: null },
      actions: <button>Remove card</button>,
      activityHref: "/admin/activity",
      retryHref: "/admin/vendors/1",
    });
    const activity = region("Recent activity");
    expect(within(activity).getByRole("alert")).toHaveTextContent("Could not load recent activity.");
    expect(within(activity).getByRole("link", { name: "Try again" })).toHaveAttribute("href", "/admin/vendors/1");
    expect(within(activity).getByRole("link", { name: "All activity" })).toHaveAttribute("href", "/admin/activity");
    expect(screen.queryByText("No activity recorded yet.")).toBeNull();
    expect(screen.getByText("Plan")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove card" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Payment stuck" })).toBeInTheDocument();
    expect(region("Kits")).toHaveTextContent("one");
  });

  it("keeps the empty state for no activity", () => {
    view({ vendor: { ...VENDOR, activity: [] } });
    expect(screen.getByText("No activity recorded yet.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("loads in the wide layout when asked", () => {
    render(<AdminVendorPageSkeleton panelsLayout="wide" />);
    const main = screen.getByRole("main");
    const wrapper = main.querySelector(".xl\\:grid-cols-2")!;
    expect(wrapper).toHaveClass("flex", "flex-col", "gap-8", "xl:grid");
    expect(wrapper.children).toHaveLength(2);
    for (const column of wrapper.children) {
      expect(column).toHaveClass("contents", "xl:flex", "xl:flex-col");
      expect(column.children).toHaveLength(1);
    }
    expect(wrapper.parentElement!.children).toHaveLength(3);
  });
});
