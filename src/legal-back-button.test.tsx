import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LegalBackButton } from "./legal-back-button";

describe("LegalBackButton", () => {
  it("goes back in browser history on click", async () => {
    const backSpy = vi.spyOn(window.history, "back").mockImplementation(() => {});
    render(<LegalBackButton />);
    await userEvent.click(screen.getByRole("button", { name: "← Back" }));
    expect(backSpy).toHaveBeenCalledOnce();
    backSpy.mockRestore();
  });

  it("goes back on touch and keeps a 44px hit area with active and focus-visible states", async () => {
    const backSpy = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const user = userEvent.setup();
    render(<LegalBackButton />);
    const back = screen.getByRole("button", { name: /back/i });
    expect(back).toHaveClass("inline-flex", "min-h-11", "items-center");
    expect(back).toHaveClass("active:text-foreground");
    expect(back).toHaveClass("focus-visible:ring-2", "focus-visible:ring-ring", "focus-visible:ring-offset-2");
    await user.pointer({ keys: "[TouchA]", target: back });
    expect(backSpy).toHaveBeenCalledOnce();
    backSpy.mockRestore();
  });
});
