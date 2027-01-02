import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ColorPicker } from "./color-picker";

describe("ColorPicker", () => {
  it("shows the value on the swatch and edits through the hex field", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ColorPicker value="#112233" onChange={onChange} label="Brand colour" />);
    const swatch = screen.getByRole("button", { name: "Brand colour" });
    expect(swatch).toHaveStyle({ backgroundColor: "rgb(17, 34, 51)" });
    await user.click(swatch);
    const hex = await screen.findByRole("textbox", { name: "Brand colour hex value" });
    expect(hex).toBeEnabled();
    await user.clear(hex);
    await user.type(hex, "ff0000");
    expect(onChange).toHaveBeenLastCalledWith("#ff0000");
  });

  it("rings the hex field like other bordered fields", async () => {
    const user = userEvent.setup();
    render(<ColorPicker value="#112233" onChange={() => {}} label="Brand" />);
    await user.click(screen.getByRole("button", { name: "Brand" }));
    expect(await screen.findByRole("textbox", { name: "Brand hex value" })).toHaveClass(
      "focus-visible:border-ring",
      "focus-visible:ring-2",
      "focus-visible:ring-ring",
    );
  });

  it("disables the swatch and the hex field", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<ColorPicker value="#112233" onChange={() => {}} label="Brand" />);
    await user.click(screen.getByRole("button", { name: "Brand" }));
    expect(await screen.findByRole("textbox", { name: "Brand hex value" })).toBeEnabled();
    rerender(<ColorPicker value="#112233" onChange={() => {}} label="Brand" disabled />);
    expect(screen.getByRole("button", { name: "Brand" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Brand hex value" })).toBeDisabled();
  });

  it("is exported from the package root", async () => {
    const root = await import("./index");
    expect(root.ColorPicker).toBe(ColorPicker);
  });
});
