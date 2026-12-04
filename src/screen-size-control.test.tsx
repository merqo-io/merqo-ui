import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { ScreenSizeControl } from "./screen-size-control";

describe("ScreenSizeControl", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("grows, shrinks and resets, remembering the choice under its key", () => {
    render(<ScreenSizeControl storageKey="test:scale:board" />);
    expect(screen.getByRole("button", { name: "Reset text size" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Larger text" }));
    expect(screen.getByRole("button", { name: "Reset text size" }).textContent).toBe("115%");
    expect(window.localStorage.getItem("test:scale:board")).toBe("1.15");
    expect(window.localStorage.getItem("test:scale:display")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Smaller text" }));
    fireEvent.click(screen.getByRole("button", { name: "Smaller text" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset text size" }));
    expect(window.localStorage.getItem("test:scale:board")).toBe("1");
  });

  it("uses 44px touch targets", () => {
    render(<ScreenSizeControl storageKey="test:scale:board" />);
    for (const b of screen.getAllByRole("button")) {
      expect(b).toHaveClass("min-h-11", "min-w-11");
    }
  });

  it("starts at and resets to defaultScale", () => {
    render(<ScreenSizeControl storageKey="test:scale:tv" defaultScale={0.6} />);
    const reset = screen.getByRole("button", { name: "Reset text size" });
    expect(reset.textContent).toBe("60%");
    expect(reset).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Larger text" }));
    expect(reset.textContent).toBe("75%");
    fireEvent.click(reset);
    expect(reset.textContent).toBe("60%");
  });
});
