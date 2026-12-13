import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TierChip } from "./tier-chip";

describe("TierChip", () => {
  it.each([
    ["free", "Free"],
    ["FREE", "Free"],
    ["pro", "Pro"],
    ["qkit", "Pro"],
    ["paid", "Pro"],
    ["starter", "Pro"],
    ["enterprise", "Enterprise"],
  ])("labels %s as %s", (tier, label) => {
    render(<TierChip tier={tier} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("is muted for free and filled for a paid plan", () => {
    const { rerender } = render(<TierChip tier="free" />);
    expect(screen.getByText("Free")).toHaveClass("bg-muted", "text-muted-foreground");
    rerender(<TierChip tier="pro" />);
    expect(screen.getByText("Pro")).toHaveClass("bg-secondary", "text-secondary-foreground");
    expect(screen.getByText("Pro")).not.toHaveClass("bg-muted");
  });

  it("merges a custom className", () => {
    render(<TierChip tier="pro" className="ml-2" />);
    expect(screen.getByText("Pro")).toHaveClass("ml-2", "rounded-full");
  });
});
