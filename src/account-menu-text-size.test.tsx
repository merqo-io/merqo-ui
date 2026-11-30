import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "next-themes";
import { AccountMenu } from "./account-menu";

const KEY = "test:scale:menu";

const baseProps = {
  vendor: { name: "Manfred" },
  signOutAction: vi.fn().mockResolvedValue(undefined),
  getHelp: { type: "mailto" as const, address: "support@merqo.app" },
  onFeedbackSubmit: vi.fn().mockResolvedValue(undefined),
};

function renderMenu(props: Partial<Parameters<typeof AccountMenu>[0]> = {}) {
  return render(
    <ThemeProvider attribute="class">
      <AccountMenu {...baseProps} {...props} />
    </ThemeProvider>,
  );
}

async function openMenu(props: Partial<Parameters<typeof AccountMenu>[0]> = {}) {
  const user = userEvent.setup();
  renderMenu(props);
  await user.click(screen.getByRole("button", { name: /account menu/i }));
  return user;
}

describe("AccountMenu text size", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.style.fontSize = "";
  });

  it("applies the saved scale while the menu is closed", () => {
    window.localStorage.setItem(KEY, "1.5");
    renderMenu({ textSizeKey: KEY });
    expect(document.documentElement.style.fontSize).toBe("150%");
  });

  it("shows no text size row and leaves the root alone without the prop", async () => {
    await openMenu();
    expect(screen.queryByText("Text size")).not.toBeInTheDocument();
    expect(document.documentElement.style.fontSize).toBe("");
  });

  it("steps the size without closing the menu and keeps it after close", async () => {
    const user = await openMenu({ textSizeKey: KEY });
    await user.click(screen.getByRole("menuitem", { name: "Larger text" }));
    expect(screen.getByRole("menuitem", { name: "Reset text size" })).toHaveTextContent("115%");
    expect(document.documentElement.style.fontSize).toBe("115%");
    expect(window.localStorage.getItem(KEY)).toBe("1.15");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByText("Text size")).not.toBeInTheDocument());
    expect(document.documentElement.style.fontSize).toBe("115%");
  });
});
