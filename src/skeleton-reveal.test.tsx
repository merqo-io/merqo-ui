import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { SkeletonReveal } from "./skeleton-reveal";

describe("SkeletonReveal", () => {
  it("shows the skeleton while loading", () => {
    render(
      <SkeletonReveal loading skeleton={<p>skeleton</p>}>
        <p>content</p>
      </SkeletonReveal>,
    );
    expect(screen.getByText("skeleton")).toBeInTheDocument();
    expect(screen.queryByText("content")).toBeNull();
  });

  it("fades the content in from transparent, 1ms under reduced motion", () => {
    const { container } = render(
      <SkeletonReveal loading={false} skeleton={<p>skeleton</p>} className="extra">
        <p>content</p>
      </SkeletonReveal>,
    );
    expect(screen.queryByText("skeleton")).toBeNull();
    expect(container.querySelector("[data-slot='skeleton-reveal']")).toHaveClass(
      "starting:opacity-0",
      "transition-opacity",
      "duration-200",
      "motion-reduce:duration-1",
      "extra",
    );
    expect(screen.getByText("content")).toBeInTheDocument();
  });
});
