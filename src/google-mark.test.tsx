import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { GoogleMark } from "./google-mark";

describe("GoogleMark", () => {
  it("is a decorative svg so the button's own label names the action", () => {
    const { container } = render(<GoogleMark />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("viewBox", "0 0 24 24");
  });

  it("draws the four brand-coloured segments", () => {
    const { container } = render(<GoogleMark />);
    const fills = Array.from(container.querySelectorAll("path")).map((p) => p.getAttribute("fill"));
    expect(fills).toEqual(["#4285F4", "#34A853", "#FBBC05", "#EA4335"]);
  });
});
