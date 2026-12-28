import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AdminOverview, type AdminOverviewProps } from "./admin-overview";
import { AdminOverviewSkeleton } from "./admin-page-skeletons";
import { AdminShell } from "./admin-shell";
import { AdminActivityPage } from "./admin-activity-page";
import { parseAdminActivityParams } from "./admin-list-params";
import { ADMIN_WIDTH } from "./admin-width";

const FULL: AdminOverviewProps = {
  attention: [
    { id: "1", title: "Lumen Bakes", detail: "4 refunds", href: "/admin/vendors/1", status: "attention" },
    { id: "2", title: "Printer queue", status: <span>Offline</span> },
    { id: "3", title: "No status here" },
  ],
  metrics: [
    { label: "Vendors", value: 3, detail: "2 Free, 1 Pro", href: "/admin/vendors" },
    { label: "Transactions", value: 148 },
  ],
  activity: { content: <ul aria-label="feed" />, action: <a href="/admin/activity">All activity</a> },
  shortcuts: [
    { title: "Vendors by status", items: [{ label: "Stuck", value: 1, href: "/admin/vendors?status=stuck" }] },
    { title: "Security, last 24 hours", items: [{ label: "Failed sign-ins", value: 0 }] },
  ],
  children: <section aria-label="Funnel">funnel</section>,
};

const headings = () => screen.getAllByRole("heading").map((heading) => heading.textContent);
const metrics = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ label: `Metric ${index + 1}`, value: index }));
const strip = () => screen.getByRole("list", { name: "Key numbers" });

describe("AdminOverview", () => {
  it("fixes the order of heading, attention, numbers, activity, shortcuts and kit sections", () => {
    render(<AdminOverview {...FULL} />);
    expect(headings()).toEqual([
      "Overview",
      "Needs attention",
      "Key numbers",
      "Recent activity",
      "Vendors by status",
      "Security, last 24 hours",
    ]);
    const shortcut = screen.getByRole("region", { name: "Security, last 24 hours" });
    const funnel = screen.getByRole("region", { name: "Funnel" });
    expect(shortcut.compareDocumentPosition(funnel) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("main")).toHaveClass(...ADMIN_WIDTH.split(" "));
  });

  it("takes a title, description, actions and an activity title", () => {
    render(
      <AdminOverview
        attention={[]}
        metrics={[]}
        title="Home"
        description="Today"
        actions={<button type="button">Export</button>}
        activity={{ title: "Recent payments", content: "feed" }}
      />,
    );
    expect(headings()).toEqual(["Home", "Needs attention", "Recent payments"]);
    expect(screen.getByText("Today")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export" })).toBeInTheDocument();
  });

  it("shows attention titles, details, vendor statuses and kit status nodes", () => {
    render(<AdminOverview {...FULL} />);
    const block = screen.getByRole("region", { name: "Needs attention" });
    expect(within(block).getByRole("link", { name: "Lumen Bakes" })).toHaveClass("min-h-11");
    expect(block).toHaveTextContent("4 refunds");
    expect(block).toHaveTextContent("Needs attentionLumen Bakes");
    expect(within(block).getByText("Offline")).toBeInTheDocument();
    expect(within(block).queryByText("No status")).toBeNull();
    expect(within(block).queryByRole("link", { name: "Printer queue" })).toBeNull();
  });

  it("says when nothing needs attention", () => {
    render(<AdminOverview attention={[]} metrics={metrics(1)} />);
    expect(screen.getByText("Nothing needs attention.")).toBeInTheDocument();
  });

  it("says when attention and key numbers failed to load", () => {
    render(<AdminOverview attention={null} metrics={null} retryHref="/admin" />);
    const [attention, numbers] = screen.getAllByRole("alert");
    expect(attention).toHaveTextContent("Could not load what needs attention.");
    expect(numbers).toHaveTextContent("Could not load the key numbers.");
    expect(screen.getAllByRole("link", { name: "Try again" })[0]).toHaveAttribute("href", "/admin");
  });

  it("links a whole metric cell and a whole shortcut row when given an href", async () => {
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
    render(<AdminOverview {...FULL} LinkComponent={Link} />);
    const cell = screen.getByRole("link", { name: /Vendors\s*3/ });
    expect(cell).toHaveClass("min-h-11", "flex-1");
    const row = screen.getByRole("link", { name: /Stuck\s*1/ });
    expect(row).toHaveClass("min-h-11", "justify-between");
    await userEvent.setup().pointer({ keys: "[TouchA]", target: row });
    expect(onOpen).toHaveBeenCalledWith("/admin/vendors?status=stuck");
    expect(screen.queryByRole("link", { name: /Transactions/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /Failed sign-ins/ })).toBeNull();
    expect(screen.getByText("Failed sign-ins").parentElement).toHaveClass("min-h-11");
  });

  it.each([
    [1, "grid-cols-2", "col-span-2"],
    [2, "grid-cols-2", ""],
    [3, "grid-cols-2 @md:grid-cols-3", "col-span-2 @md:col-span-1"],
    [4, "grid-cols-2 @2xl:grid-cols-4", ""],
    [5, "grid-cols-2 @md:grid-cols-3 @2xl:grid-cols-5", "col-span-2 @2xl:col-span-1"],
    [6, "grid-cols-2 @md:grid-cols-3 @4xl:grid-cols-6", ""],
    [7, "grid-cols-2 @2xl:grid-cols-4 @4xl:grid-cols-7", "col-span-2 @4xl:col-span-1"],
    [8, "grid-cols-2 @2xl:grid-cols-4 @5xl:grid-cols-8", ""],
  ])("lays out %i metrics with no lone cell", (count, columns, first) => {
    render(<AdminOverview attention={[]} metrics={metrics(count)} />);
    expect(strip()).toHaveClass(...columns.split(" "), "auto-rows-fr", "-mt-px", "-ml-px");
    const cells = within(strip()).getAllByRole("listitem");
    expect(cells).toHaveLength(count);
    for (const cell of cells) expect(cell).toHaveClass("border-t", "border-l");
    const spanning = cells.map((cell) => cell.className.split(" ").filter((c) => c.includes("col-span")).join(" "));
    expect(spanning).toEqual([first, ...Array<string>(count - 1).fill("")]);
  });

  it("splits into two columns from lg when there is a main column", () => {
    render(<AdminOverview {...FULL} />);
    const grid = screen.getByRole("region", { name: "Needs attention" }).parentElement;
    expect(grid).toHaveClass("lg:grid-rows-[auto_1fr]", "lg:grid-cols-[minmax(0,23rem)_minmax(0,1fr)]");
    expect(screen.getByRole("region", { name: "Recent activity" }).parentElement).toHaveClass("lg:col-start-2", "lg:row-span-2");
  });

  it("leaves no empty column when activity, numbers or shortcuts are missing", () => {
    const { rerender } = render(<AdminOverview attention={[]} metrics={[]} shortcuts={[{ title: "Empty", items: [] }]} />);
    const block = () => screen.getByRole("region", { name: "Needs attention" });
    expect(headings()).toEqual(["Overview", "Needs attention"]);
    expect(block().parentElement!.className).not.toContain("lg:grid");
    expect(block().parentElement!.children).toHaveLength(1);
    rerender(<AdminOverview attention={[]} metrics={[]} shortcuts={FULL.shortcuts} />);
    expect(block().parentElement).toHaveClass("lg:grid-cols-2");
    rerender(<AdminOverview attention={[]} metrics={metrics(2)} activity={{ content: null }} />);
    expect(screen.queryByRole("region", { name: "Recent activity" })).toBeNull();
    expect(block().parentElement!.children).toHaveLength(2);
  });
});

describe("AdminOverviewSkeleton", () => {
  it("announces loading in the overview layout", () => {
    render(<AdminOverviewSkeleton />);
    expect(screen.getByRole("heading", { name: "Overview" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("main").innerHTML).toContain("lg:grid-cols-[minmax(0,23rem)_minmax(0,1fr)]");
  });
});

describe("admin width", () => {
  it("is shared by the header, the tabs and the page", () => {
    render(
      <AdminShell wordmark="Kit" tabs={[{ href: "/admin", label: "Overview" }]} pathname="/admin">
        <AdminActivityPage manifest={{ capabilities: {} }} state={parseAdminActivityParams({}, { capabilities: {} })} result={{ rows: [], total: 0 }} />
      </AdminShell>,
    );
    const classes = ADMIN_WIDTH.split(" ");
    expect(classes).toContain("max-w-screen-2xl");
    const [banner] = screen.getAllByRole("banner");
    const row = banner.firstElementChild!;
    expect(row).toHaveClass(...classes, "px-5");
    expect(banner.className).not.toContain("px-");
    expect(screen.getByRole("navigation", { name: "Admin sections" }).parentElement).toHaveClass(...classes);
    expect(screen.getByRole("navigation", { name: "Admin sections" })).toHaveClass("px-5");
    expect(screen.getByRole("main")).toHaveClass(...classes, "px-5");
  });
});
