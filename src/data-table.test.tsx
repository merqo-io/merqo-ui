import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DataTable, type DataTableColumn } from "./data-table";

type Row = { id: string; name: string; amount: number };

const ROWS: Row[] = [
  { id: "1", name: "Alice", amount: 500 },
  { id: "2", name: "Bob", amount: 1200 },
];

const COLUMNS: DataTableColumn<Row>[] = [
  { header: "Name", cell: (r) => r.name },
  { header: "Amount", cell: (r) => `$${r.amount}`, className: "text-right" },
];

describe("DataTable", () => {
  it("renders the default empty state when rows is empty", () => {
    render(<DataTable rows={[]} columns={COLUMNS} getRowKey={(r) => r.id} />);
    expect(screen.getByText("No data yet.")).toBeInTheDocument();
  });

  it("renders a custom empty state", () => {
    render(<DataTable rows={[]} columns={COLUMNS} getRowKey={(r) => r.id} emptyState="No bookings yet." />);
    expect(screen.getByText("No bookings yet.")).toBeInTheDocument();
    expect(screen.queryByText("No data yet.")).not.toBeInTheDocument();
  });

  it("renders one header per column and one row per data row", () => {
    render(<DataTable rows={ROWS} columns={COLUMNS} getRowKey={(r) => r.id} />);
    expect(screen.getByText("Name")).toBeInTheDocument();
    expect(screen.getByText("Amount")).toBeInTheDocument();
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("$1200")).toBeInTheDocument();
  });

  it("applies a column's className to both its header and its cells", () => {
    render(<DataTable rows={ROWS} columns={COLUMNS} getRowKey={(r) => r.id} />);
    expect(screen.getByText("Amount")).toHaveClass("text-right");
    expect(screen.getByText("$500")).toHaveClass("text-right");
  });

  it("lets cells and headers wrap so long values stay readable on a phone", () => {
    render(<DataTable rows={ROWS} columns={COLUMNS} getRowKey={(r) => r.id} />);
    for (const el of [screen.getByText("Name"), screen.getByText("Alice")]) {
      expect(el.className).not.toContain("whitespace-nowrap");
    }
    expect(screen.getByText("Alice")).toHaveClass("break-words");
  });

  it("wraps only a long whitespace-free token in a wrap-anywhere span", () => {
    const EMAIL = "mei.ling.tan.very.long@example-vendor.com";
    render(
      <DataTable
        rows={[{ id: "1", name: `Hi there ${EMAIL}`, amount: 1 }]}
        getRowKey={(r) => r.id}
        columns={[{ header: "Name", cell: (r) => r.name }]}
      />,
    );
    const span = screen.getByText(EMAIL);
    expect(span).toHaveClass("wrap-anywhere");
    expect(span.parentElement).toHaveClass("break-words");
    expect(span.parentElement).not.toHaveClass("wrap-anywhere");
    expect(screen.getByRole("cell")).toHaveTextContent(`Hi there ${EMAIL}`);
  });

  it("leaves short words and node cells unwrapped", () => {
    render(
      <DataTable
        rows={ROWS}
        getRowKey={(r) => r.id}
        columns={[
          { header: "Name", cell: (r) => r.name },
          { header: "Node", cell: () => <b data-testid="node">averyveryverylongunbrokenword</b> },
        ]}
      />,
    );
    expect(screen.getByText("Alice").querySelector(".wrap-anywhere")).toBeNull();
    expect(screen.getAllByTestId("node")[0]!.parentElement).toHaveClass("break-words");
    expect(screen.getAllByTestId("node")[0]!).not.toHaveClass("wrap-anywhere");
  });

  it("wraps header text at word boundaries, not anywhere", () => {
    render(<DataTable rows={ROWS} columns={COLUMNS} getRowKey={(r) => r.id} />);
    const th = screen.getByText("Name");
    expect(th).not.toHaveClass("wrap-anywhere", "hyphens-auto");
    expect(th).toHaveClass("break-words");
  });

  it("keeps end-aligned headers on one line", () => {
    render(
      <DataTable
        rows={ROWS}
        columns={[{ header: "Total", cell: (r) => r.amount, align: "end" }]}
        getRowKey={(r) => r.id}
      />,
    );
    expect(screen.getByText("Total")).toHaveClass("whitespace-nowrap");
    expect(screen.getByText("Total")).not.toHaveClass("break-words");
  });

  it("renders node headers and uses id as the key without warnings", () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const columns: DataTableColumn<Row>[] = [
      { id: "a", header: <span data-testid="h1">Kit</span>, cell: (r) => r.name },
      { id: "b", header: <span data-testid="h2">Kit</span>, cell: (r) => r.id },
      { header: <b>No id</b>, cell: (r) => r.id },
    ];
    render(<DataTable rows={ROWS} columns={columns} getRowKey={(r) => r.id} />);
    expect(screen.getByTestId("h1")).toBeInTheDocument();
    expect(screen.getByTestId("h2")).toBeInTheDocument();
    expect(screen.getByText("No id")).toBeInTheDocument();
    expect(err).not.toHaveBeenCalled();
    err.mockRestore();
  });

  it("names the table for assistive tech when given a caption", () => {
    render(<DataTable rows={ROWS} columns={COLUMNS} getRowKey={(r) => r.id} caption="Recent payments" />);
    expect(screen.getByRole("table", { name: "Recent payments" })).toBeInTheDocument();
  });

  it("renders no caption element by default", () => {
    const { container } = render(<DataTable rows={ROWS} columns={COLUMNS} getRowKey={(r) => r.id} />);
    expect(container.querySelector("caption")).toBeNull();
  });
});

describe("DataTable data shapes", () => {
  const LONG = "a.very.long.unbroken.address.that.would.widen.the.column@example-domain-name.com";

  it('align "end" right-aligns the header and every cell with tabular figures', () => {
    render(
      <DataTable
        rows={ROWS}
        getRowKey={(r) => r.id}
        columns={[
          { header: "Name", cell: (r) => r.name },
          { header: "Amount", cell: (r) => `$${r.amount}`, align: "end" },
        ]}
      />,
    );
    for (const el of [
      screen.getByRole("columnheader", { name: "Amount" }),
      screen.getByText("$500"),
      screen.getByText("$1200"),
    ]) {
      expect(el).toHaveClass("text-end", "tabular-nums");
    }
    expect(screen.getByText("$500")).toHaveClass("whitespace-nowrap");
  });

  it("leaves the default column as it was and keeps className composing", () => {
    render(
      <DataTable
        rows={ROWS}
        getRowKey={(r) => r.id}
        columns={[{ header: "Name", cell: (r) => r.name, className: "w-32" }]}
      />,
    );
    const cell = screen.getByText("Alice");
    expect(cell).toHaveClass("w-32", "break-words");
    expect(cell).not.toHaveClass("text-end", "tabular-nums");
    expect(screen.getByRole("columnheader", { name: "Name" })).toHaveClass("text-left", "w-32");
  });

  it("breaks a long unbroken string so it cannot widen the table", () => {
    render(
      <DataTable
        rows={[{ id: "1", name: LONG, amount: 1 }]}
        getRowKey={(r) => r.id}
        columns={[{ header: "Email", cell: (r) => r.name }]}
      />,
    );
    const cell = screen.getByText(LONG);
    expect(cell).toHaveClass("wrap-anywhere");
    expect(cell.parentElement).toHaveClass("break-words");
  });
});

describe("DataTable stickyFirstColumn", () => {
  const sticky = (extra: Partial<React.ComponentProps<typeof DataTable<Row>>> = {}) =>
    render(
      <DataTable
        rows={ROWS}
        columns={COLUMNS}
        getRowKey={(r) => r.id}
        caption="Vendors"
        stickyFirstColumn
        {...extra}
      />,
    );

  it("changes nothing when off", () => {
    const { container } = render(
      <DataTable rows={ROWS} columns={COLUMNS} getRowKey={(r) => r.id} />,
    );
    expect(screen.queryByRole("region")).toBeNull();
    expect(container.innerHTML).not.toMatch(/sticky|tabindex/);
    expect(screen.getByRole("cell", { name: "Alice" }).firstElementChild).toBeNull();
  });

  it("pins only the first column, on an opaque background that also covers hover", () => {
    sticky();
    for (const cell of [
      screen.getByRole("columnheader", { name: "Name" }),
      screen.getByRole("cell", { name: "Alice" }),
    ]) {
      expect(cell).toHaveClass("sticky", "left-0", "bg-background");
    }
    expect(screen.getByRole("cell", { name: "Alice" })).toHaveClass(
      "group-hover/row:bg-linear-to-r",
    );
    expect(screen.getByRole("cell", { name: "$500" })).not.toHaveClass("sticky");
  });

  it("limits the pinned column's width", () => {
    sticky();
    const inner = screen.getByRole("cell", { name: "Alice" }).firstElementChild;
    expect(inner).toHaveClass("max-w-36", "sm:max-w-xs");
  });

  it("lets a column class replace the pinned background", () => {
    sticky({ columns: [{ header: "Name", cell: (r) => r.name, className: "bg-card" }] });
    const cell = screen.getByRole("cell", { name: "Alice" });
    expect(cell).toHaveClass("bg-card");
    expect(cell).not.toHaveClass("bg-background");
  });

  it("is a keyboard-reachable region named by the caption, else Table", async () => {
    sticky();
    const region = screen.getByRole("region", { name: "Vendors" });
    await userEvent.setup().tab();
    expect(region).toHaveFocus();
  });

  it("falls back to a generic region name", () => {
    sticky({ caption: undefined });
    expect(screen.getByRole("region", { name: "Table" })).toBeInTheDocument();
  });

  it("cues more columns only while there is more to scroll, and marks a scrolled table", () => {
    const size = vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(600);
    const box = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
    sticky();
    const region = screen.getByRole("region");
    const frame = region.parentElement!;
    expect(frame.querySelector("[data-slot=more-columns]")).toBeInTheDocument();
    expect(frame).toHaveAttribute("data-scrolled", "false");
    region.scrollLeft = 300;
    fireEvent.scroll(region);
    expect(frame.querySelector("[data-slot=more-columns]")).toBeNull();
    expect(frame).toHaveAttribute("data-scrolled", "true");
    size.mockRestore();
    box.mockRestore();
  });

  it("sets scroll padding to the pinned width, so focus is not hidden behind it", () => {
    const width = vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(144);
    sticky();
    expect(screen.getByRole("region").style.scrollPaddingLeft).toBe("144px");
    width.mockRestore();
  });

  it("keeps an end-aligned first column right-aligned and lets a long value wrap", () => {
    sticky({ columns: [{ header: "Amount", cell: (r) => `$${r.amount}`, align: "end" }] });
    const inner = screen.getByRole("cell", { name: "$500" }).firstElementChild;
    expect(inner).toHaveClass("ms-auto", "whitespace-normal");
  });
});
