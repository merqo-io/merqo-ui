import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PageHeader } from "./page-header";

describe("PageHeader", () => {
  it("renders the title as the single h1", () => {
    render(<PageHeader title="Orders" />);
    expect(screen.getByRole("heading", { level: 1, name: "Orders" })).toBeInTheDocument();
  });

  it("shows the eyebrow and description", () => {
    render(<PageHeader eyebrow="Shop" title="Orders" description="All recent orders" />);
    expect(screen.getByText("Shop")).toBeInTheDocument();
    expect(screen.getByText("All recent orders")).toBeInTheDocument();
  });

  it("uses children as the description, but description wins", () => {
    const { rerender } = render(<PageHeader title="T">From children</PageHeader>);
    expect(screen.getByText("From children")).toBeInTheDocument();
    rerender(
      <PageHeader title="T" description="From prop">
        From children
      </PageHeader>,
    );
    expect(screen.getByText("From prop")).toBeInTheDocument();
    expect(screen.queryByText("From children")).not.toBeInTheDocument();
  });

  it("renders action, falls back to actions, and prefers action", () => {
    const { rerender } = render(<PageHeader title="T" actions={<button>Plural</button>} />);
    expect(screen.getByRole("button", { name: "Plural" })).toBeInTheDocument();
    rerender(<PageHeader title="T" action={<button>Singular</button>} actions={<button>Plural</button>} />);
    expect(screen.getByRole("button", { name: "Singular" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Plural" })).not.toBeInTheDocument();
  });

  it("renders a {href,label} back object as a touch-sized link", () => {
    render(<PageHeader title="T" back={{ href: "/orders", label: "Back to orders" }} />);
    const link = screen.getByRole("link", { name: "Back to orders" });
    expect(link).toHaveAttribute("href", "/orders");
    expect(link).toHaveClass("min-h-11");
  });

  it("renders a back node as given", () => {
    render(<PageHeader title="T" back={<button>Custom back</button>} />);
    expect(screen.getByRole("button", { name: "Custom back" })).toBeInTheDocument();
  });

  it("omits optional slots when absent and forwards header props", () => {
    render(<PageHeader title="T" className="extra" data-testid="hdr" />);
    const header = screen.getByTestId("hdr");
    expect(header.tagName).toBe("HEADER");
    expect(header).toHaveClass("mb-7", "extra");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
