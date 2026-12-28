import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { render, screen } from "@testing-library/react";
import { AuditLogTable, type AuditLogEntry } from "./audit-log-table";
import { GROUP } from "./recipes";

describe("AuditLogTable header", () => {
  it("uses the sentence-case label recipe for column headings", () => {
    const { container } = render(<AuditLogTable entries={[]} />);
    expect(container.innerHTML).not.toMatch(/uppercase|tracking-wider/);
  });

  it("filled header row is sentence case", () => {
    const { container } = render(
      <AuditLogTable
        entries={[{ id: "1", createdAt: "2025-01-01T00:00:00Z", actor: "a", action: "x", target: "t" } satisfies AuditLogEntry]}
      />,
    );
    expect(container.innerHTML).not.toMatch(/uppercase|tracking-wider/);
    const head = container.firstElementChild!.firstElementChild as HTMLElement;
    expect(head).toHaveClass("text-xs");
    expect(head).not.toHaveClass("text-sm");
  });
});

describe("AuditLogTable frame", () => {
  it("is an in-page group, with no shadow, filled or empty", () => {
    const { container, rerender } = render(<AuditLogTable entries={[]} />);
    const empty = container.firstElementChild as HTMLElement;
    expect(empty).toHaveClass("rounded-xl", "border");
    expect(empty.className).not.toMatch(/rounded-2xl|shadow/);
    rerender(
      <AuditLogTable
        entries={[{ id: "1", actor: "a", action: "x", target: null, detail: null, createdAt: "2026-08-19T10:00:00.000Z" }]}
      />,
    );
    const frame = container.firstElementChild as HTMLElement;
    expect(frame).toHaveClass(GROUP.split(" ")[0]);
    expect(frame.className).not.toMatch(/rounded-2xl|shadow/);
  });
});

describe("AuditLogTable", () => {
  const entries: AuditLogEntry[] = [
    {
      id: "1",
      actor: "clarence@merqo.io",
      action: "set_vendor_plan",
      target: "Auntie Lim's Kopitiam",
      detail: "plan: pro",
      createdAt: "2026-08-19T10:00:00.000Z",
    },
    {
      id: "2",
      actor: "clarence@merqo.io",
      action: "set_pricing",
      target: null,
      detail: null,
      createdAt: new Date("2026-08-18T09:00:00.000Z"),
    },
  ];

  it("renders the header columns", () => {
    render(<AuditLogTable entries={[]} />);
    expect(screen.getByText("No activity recorded yet.")).toBeInTheDocument();
  });

  it("renders a custom empty state", () => {
    render(<AuditLogTable entries={[]} emptyState="Nothing to see." />);
    expect(screen.getByText("Nothing to see.")).toBeInTheDocument();
    expect(screen.queryByText("No activity recorded yet.")).not.toBeInTheDocument();
  });

  it("renders one row per entry, actor and target as given", () => {
    render(<AuditLogTable entries={entries} />);
    expect(screen.getAllByText("clarence@merqo.io")).toHaveLength(2);
    expect(screen.getByText("Auntie Lim's Kopitiam")).toBeInTheDocument();
  });

  it("humanises the action code when formatAction is omitted", () => {
    render(<AuditLogTable entries={entries} />);
    expect(screen.getByText("Set vendor plan")).toBeInTheDocument();
    expect(screen.queryByText("set_vendor_plan")).not.toBeInTheDocument();
  });

  it("humanises hyphens as well as underscores", () => {
    render(<AuditLogTable entries={[{ ...entries[0], action: "reset-vendor_pin" }]} />);
    expect(screen.getByText("Reset vendor pin")).toBeInTheDocument();
  });

  it("maps the action through formatAction when given", () => {
    render(
      <AuditLogTable
        entries={entries}
        formatAction={(action) => (action === "set_vendor_plan" ? "Plan changed" : action)}
      />,
    );
    expect(screen.getByText("Plan changed")).toBeInTheDocument();
    expect(screen.queryByText("set_vendor_plan")).not.toBeInTheDocument();
  });

  it("renders no em dash for a missing target and exposes it to assistive tech", () => {
    const { container } = render(<AuditLogTable entries={[entries[1]]} />);
    expect(container).not.toHaveTextContent("—");
    const note = screen.getByText("No target");
    expect(note).toHaveClass("sr-only");
  });

  it("treats an empty target string like a missing one", () => {
    render(<AuditLogTable entries={[{ ...entries[1], target: "" }]} />);
    expect(screen.getByText("No target")).toBeInTheDocument();
  });

  it("renders detail as a secondary line under the action when present", () => {
    render(<AuditLogTable entries={[entries[0]]} />);
    expect(screen.getByText("plan: pro")).toBeInTheDocument();
  });

  it("uses a custom dateFormatter when given", () => {
    render(<AuditLogTable entries={[entries[0]]} dateFormatter={() => "just now"} />);
    expect(screen.getByText("just now")).toBeInTheDocument();
  });
});

describe("AuditLogTable small screens", () => {
  const entry: AuditLogEntry = {
    id: "1",
    actor: "someone.with.a.very.long.address@example.com",
    action: "set_plan",
    target: "Stall",
    detail: null,
    createdAt: "2026-08-19T10:00:00.000Z",
  };

  it("stacks each row below sm and only uses the column grid from sm up", () => {
    const { container } = render(<AuditLogTable entries={[entry]} />);
    const row = screen.getByText("someone.with.a.very.long.address@example.com").parentElement as HTMLElement;
    expect(row).toHaveClass("flex", "flex-col", "sm:grid");
    expect(container.innerHTML).not.toMatch(/(^|[ "])grid-cols-\[/);
    expect(row.className).toContain("sm:grid-cols-");
  });

  it("hides the column header row below sm and labels the stacked values instead", () => {
    render(<AuditLogTable entries={[entry]} />);
    const header = screen.getAllByText("Actor")[0].parentElement as HTMLElement;
    expect(header).toHaveClass("hidden", "sm:grid");
    const actor = screen.getByText("someone.with.a.very.long.address@example.com");
    expect(actor).toHaveClass("wrap-anywhere");
    expect(actor.querySelector("span")).toHaveClass("sm:hidden");
  });
});

describe("AuditLogTable empty state alignment", () => {
  it("left-aligns the empty message", () => {
    render(<AuditLogTable entries={[]} />);
    const msg = screen.getByText("No activity recorded yet.");
    expect(msg).toHaveClass("text-left");
    expect(msg).not.toHaveClass("text-center");
  });
});

describe("AuditLogTable data shapes", () => {
  const entry = (createdAt: string | Date): AuditLogEntry => ({
    id: "1",
    createdAt,
    actor: "actor@example.com",
    action: "x",
    target: "t",
  });

  it("renders the default timestamp in Singapore time regardless of runtime locale", () => {
    render(<AuditLogTable entries={[entry("2026-11-07T17:30:00Z")]} />);
    expect(screen.getByText("8 Nov 2026, 1:30 am")).toHaveClass("tabular-nums");
  });

  it("still lets dateFormatter override the default", () => {
    render(<AuditLogTable entries={[entry("2026-11-07T17:30:00Z")]} dateFormatter={() => "custom"} />);
    expect(screen.getByText("custom")).toBeInTheDocument();
    expect(screen.queryByText("8 Nov 2026, 1:30 am")).not.toBeInTheDocument();
  });

  it("wraps long actor and action text anywhere", () => {
    render(<AuditLogTable entries={[entry("2026-11-07T17:30:00Z")]} />);
    expect(screen.getByText("actor@example.com", { exact: false })).toHaveClass("wrap-anywhere");
    expect(screen.getByText("X")).toHaveClass("wrap-anywhere");
  });
});

describe("AuditLogTable reason and outcome", () => {
  const base = { actor: "staff@example.com", action: "qkit.vendor.suspend", createdAt: "2026-11-07T17:30:00Z" };

  it.each([
    ["started", "Started"],
    ["completed", "Completed"],
    ["failed", "Failed"],
  ] as const)("writes the %s outcome as text", (outcome, text) => {
    render(<AuditLogTable entries={[{ ...base, id: "1", outcome }]} />);
    expect(screen.getByText(text, { exact: false, selector: "[data-slot=outcome]" })).toHaveTextContent(
      `Outcome: ${text}`,
    );
  });

  it("shows the reason on both the started and the outcome row", () => {
    render(
      <AuditLogTable
        entries={[
          { ...base, id: "2", outcome: "failed", reason: "Chargeback fraud" },
          { ...base, id: "1", outcome: "started", reason: "Chargeback fraud" },
        ]}
      />,
    );
    expect(screen.getAllByText("Reason: Chargeback fraud")).toHaveLength(2);
  });

  it("adds nothing for an entry with neither, or with an unknown outcome", () => {
    const { container } = render(
      <AuditLogTable
        entries={[
          { ...base, id: "1" },
          { ...base, id: "2", outcome: "queued" as never, reason: null },
        ]}
      />,
    );
    expect(container.querySelector("[data-slot=outcome]")).toBeNull();
    expect(screen.queryByText(/Reason/)).toBeNull();
  });
});

describe("AuditLogTable columns", () => {
  const entries: AuditLogEntry[] = [
    { id: "1", actor: "a", action: "x", target: "t", createdAt: "2026-08-19T10:00:00.000Z" },
    { id: "2", actor: "someone.with.a.long.address@example.com", action: "y", target: null, createdAt: "2026-01-01T00:00:00.000Z" },
  ];

  it("sizes the columns once, for the header and every row", () => {
    const { container } = render(<AuditLogTable entries={entries} />);
    const frame = container.firstElementChild as HTMLElement;
    expect(frame.className).toContain("sm:grid-cols-[");
    const lines = Array.from(frame.children) as HTMLElement[];
    expect(lines).toHaveLength(3);
    for (const line of lines) {
      expect(line).toHaveClass(
        "sm:col-span-4",
        "sm:supports-[grid-template-columns:subgrid]:grid-cols-subgrid",
        "sm:gap-x-4",
      );
      // Without subgrid a line still needs its own four columns, or its cells stack.
      expect(line).not.toHaveClass("sm:grid-cols-subgrid");
      expect(line).toHaveClass("sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)_auto]");
    }
  });
});

describe("AuditLogTable linked targets", () => {
  const entry = { id: "l1", actor: "staff", action: "x", target: "Booth 7", createdAt: "2026-12-01T00:00:00Z" };

  it("links a target that has a href, and a touch follows it through LinkComponent", async () => {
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
    render(<AuditLogTable entries={[{ ...entry, targetHref: "/admin/booths/7" }]} LinkComponent={Link} />);
    const link = screen.getByRole("link", { name: "Booth 7" });
    expect(link).toHaveClass("min-h-11", "min-w-11", "underline", "decoration-border", "underline-offset-4");
    await userEvent.setup().pointer({ keys: "[TouchA]", target: link });
    expect(onOpen).toHaveBeenCalledWith("/admin/booths/7");
  });

  it("uses a plain anchor by default", () => {
    render(<AuditLogTable entries={[{ ...entry, targetHref: "/admin/booths/7" }]} />);
    expect(screen.getByRole("link", { name: "Booth 7" })).toHaveAttribute("href", "/admin/booths/7");
  });

  it("stays plain text without a href, and links nothing without a target", () => {
    const { rerender } = render(<AuditLogTable entries={[entry]} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("Booth 7")).toBeInTheDocument();
    rerender(<AuditLogTable entries={[{ ...entry, target: null, targetHref: "/admin/booths/7" }]} />);
    expect(screen.queryByRole("link")).toBeNull();
  });
});

describe("AuditLogTable long addresses", () => {
  const email = "firstname.lastname@hawker.example.com";
  const entry = { id: "e1", action: "x", createdAt: "2026-12-01T00:00:00Z" };
  const pieces = (element: Element) => element.innerHTML.split("<wbr>");

  it("offers breaks after @ and dots in an actor and a target", () => {
    render(<AuditLogTable entries={[{ ...entry, actor: email, target: email }]} />);
    const [actor, target] = screen.getAllByText(email);
    for (const element of [actor, target]) {
      expect(pieces(element).slice(-3)).toEqual(["hawker.", "example.", "com"]);
      expect(element.textContent).toContain(email);
      expect(element.querySelectorAll("wbr")).toHaveLength(4);
    }
  });

  it("keeps a linked address in one run of text inside its flex link", () => {
    render(<AuditLogTable entries={[{ ...entry, actor: "staff", target: email, targetHref: "/v/1" }]} />);
    const link = screen.getByRole("link", { name: email });
    expect(link.children).toHaveLength(1);
    expect(link.firstElementChild!.querySelectorAll("wbr")).toHaveLength(4);
  });

  it("still lets an unbroken string wrap, and adds no breaks to other text", () => {
    const long = "a".repeat(80);
    render(<AuditLogTable entries={[{ ...entry, actor: long, target: "Stall No. 5" }]} />);
    expect(screen.getByText(long)).toHaveClass("wrap-anywhere");
    expect(document.querySelector("wbr")).toBeNull();
  });
});
