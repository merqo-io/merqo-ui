import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatCard } from "./stat-card";

describe("StatCard", () => {
  it("shows the label and value inside the card shell", () => {
    const { container } = render(<StatCard label="Revenue" value="$1,200" className="mine" />);
    expect(screen.getByText("Revenue")).toBeInTheDocument();
    expect(screen.getByText("$1,200")).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass("p-4", "mine");
  });

  it("shows the icon as decoration when there is no delta", () => {
    render(<StatCard label="Orders" value="4" icon={<svg data-testid="icon" />} />);
    expect(screen.getByTestId("icon").parentElement).toHaveAttribute("aria-hidden", "true");
  });

  it("ignores the icon when a delta is given", () => {
    render(<StatCard label="Orders" value="4" delta={12} icon={<svg data-testid="icon" />} />);
    expect(screen.queryByTestId("icon")).not.toBeInTheDocument();
    expect(screen.getByText("12%")).toBeInTheDocument();
  });

  it("ignores the icon when a deltaSlot is given", () => {
    render(
      <StatCard label="Orders" value="4" deltaSlot={<span>slot</span>} icon={<svg data-testid="icon" />} />,
    );
    expect(screen.getByText("slot")).toBeInTheDocument();
    expect(screen.queryByTestId("icon")).not.toBeInTheDocument();
  });

  it("still shows the icon when delta is explicitly undefined", () => {
    render(<StatCard label="Orders" value="4" delta={undefined} icon={<svg data-testid="icon" />} />);
    expect(screen.getByTestId("icon")).toBeInTheDocument();
  });

  it("tints the card and colours the value only when featured", () => {
    const { container, rerender } = render(<StatCard label="L" value="9" />);
    expect(container.firstElementChild).not.toHaveClass("border-primary/30");
    expect(screen.getByText("9")).not.toHaveClass("text-primary");
    rerender(<StatCard label="L" value="9" featured valueClassName="big" />);
    expect(container.firstElementChild).toHaveClass("border-primary/30");
    expect(screen.getByText("9")).toHaveClass("text-primary", "big");
  });
});
