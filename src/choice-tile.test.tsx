import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChoiceTile } from "./choice-tile";

describe("ChoiceTile", () => {
  it("reflects selected as aria-pressed and passes button props through", () => {
    const { rerender } = render(
      <ChoiceTile aria-label="Stamp" selected>
        Stamp
      </ChoiceTile>,
    );
    const tile = screen.getByRole("button", { name: "Stamp" });
    expect(tile).toHaveAttribute("aria-pressed", "true");
    expect(tile).toHaveAttribute("type", "button");
    expect(tile).toHaveClass("border-primary", "bg-primary/10");
    rerender(
      <ChoiceTile aria-label="Stamp" selected={false}>
        Stamp
      </ChoiceTile>,
    );
    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button")).toHaveClass("bg-card");
  });

  it("renders no aria-pressed when selected is omitted", () => {
    render(<ChoiceTile aria-label="Style">Style</ChoiceTile>);
    expect(screen.getByRole("button")).not.toHaveAttribute("aria-pressed");
  });

  it("fires onClick on touch and not when disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<ChoiceTile onClick={onClick}>Pick</ChoiceTile>);
    await user.pointer({ keys: "[TouchA]", target: screen.getByRole("button") });
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(
      <ChoiceTile onClick={onClick} disabled>
        Pick
      </ChoiceTile>,
    );
    expect(screen.getByRole("button")).toBeDisabled();
    await user.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("is exported from the package root", async () => {
    const root = await import("./index");
    expect(root.ChoiceTile).toBe(ChoiceTile);
  });
});
