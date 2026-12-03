import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { StickyActionBar } from "./sticky-action-bar";

describe("StickyActionBar", () => {
  it("renders its actions in a bottom-sticky row", () => {
    render(
      <StickyActionBar className="justify-end">
        <button type="button">Go</button>
      </StickyActionBar>,
    );
    const bar = screen.getByRole("button", { name: "Go" }).parentElement;
    expect(bar).toHaveClass("sticky", "bottom-0", "justify-end");
  });
});
