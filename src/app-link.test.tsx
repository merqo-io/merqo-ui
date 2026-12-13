import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { DefaultAppLink } from "./app-link";

describe("DefaultAppLink", () => {
  it("renders a plain anchor and forwards every anchor attribute", () => {
    render(
      <DefaultAppLink href="/pricing" className="x" target="_blank" rel="noreferrer" aria-label="Prices">
        Pricing
      </DefaultAppLink>,
    );
    const link = screen.getByRole("link", { name: "Prices" });
    expect(link.tagName).toBe("A");
    expect(link).toHaveAttribute("href", "/pricing");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noreferrer");
    expect(link).toHaveClass("x");
    expect(link).toHaveTextContent("Pricing");
  });
});
