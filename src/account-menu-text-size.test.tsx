import { Rows3 as Icon } from "lucide-react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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

  it("shows the percent in the Text size trigger under a Preferences label", async () => {
    await openMenu({ textSizeKey: KEY });
    expect(screen.getByText("Preferences")).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: /Text size · 100%/ })).toBeInTheDocument();
  });

  it("sets a preset, keeps the menu open and follows the stored value", async () => {
    const user = await openMenu({ textSizeKey: KEY });
    await user.click(screen.getByRole("menuitem", { name: /Text size/ }));
    expect(await screen.findByRole("menuitemradio", { name: "100% (Default)" })).toBeChecked();
    await user.pointer({ keys: "[TouchA]", target: screen.getByRole("menuitemradio", { name: "130%" }) });
    expect(screen.getByRole("menuitemradio", { name: "130%" })).toBeChecked();
    expect(screen.getByRole("menuitemradio", { name: "100% (Default)" })).not.toBeChecked();
    expect(screen.getByText("Preferences")).toBeInTheDocument();
    expect(screen.getByText(/Text size · 130%/)).toBeInTheDocument();
    expect(document.documentElement.style.fontSize).toBe("130%");
    expect(window.localStorage.getItem(KEY)).toBe("1.3");
  });

  it("checks the stored preset on open", async () => {
    window.localStorage.setItem(KEY, "0.75");
    const user = await openMenu({ textSizeKey: KEY });
    await user.click(screen.getByRole("menuitem", { name: /Text size · 75%/ }));
    expect(await screen.findByRole("menuitemradio", { name: "75%" })).toBeChecked();
  });

  it("renders extra preferences in the same shape", async () => {
    await openMenu({
      preferences: [{ id: "x", label: "Density", icon: Icon, valueLabel: "Compact", options: [{ label: "Roomy", icon: Icon, onSelect: vi.fn() }] }],
    });
    expect(screen.getByRole("menuitem", { name: /Density · Compact/ })).toBeInTheDocument();
  });

  it("selects a preset from the keyboard and keeps the menu open", async () => {
    const user = await openMenu({ textSizeKey: KEY });
    screen.getByRole("menuitem", { name: /Text size/ }).focus();
    await user.keyboard("{ArrowRight}");
    await screen.findByRole("menuitemradio", { name: "75%" });
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(screen.getByRole("menuitemradio", { name: "130%" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(document.documentElement.style.fontSize).toBe("130%");
    expect(screen.getByRole("menuitemradio", { name: "130%" })).toBeChecked();
    expect(screen.getByText("Preferences")).toBeInTheDocument();
  });

  it("selects a preset on a plain click event", async () => {
    const user = await openMenu({ textSizeKey: KEY });
    screen.getByRole("menuitem", { name: /Text size/ }).focus();
    await user.keyboard("{ArrowRight}");
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "130%" }));
    expect(document.documentElement.style.fontSize).toBe("130%");
    expect(screen.getByRole("menuitemradio", { name: "130%" })).toBeChecked();
    expect(screen.getByText("Preferences")).toBeInTheDocument();
  });

  it("gives every row and submenu option an icon", async () => {
    const user = await openMenu({
      textSizeKey: KEY,
      kitLocalSettingsHref: "/settings",
      getHelp: { type: "submenu", items: [{ label: "Docs", href: "/docs" }] },
      switchKits: [{ label: "Other", href: "/o" }],
      preferences: [
        { id: "x", label: "Density", icon: Icon, valueLabel: "Compact", options: [{ label: "Roomy", icon: Icon, onSelect: vi.fn() }] },
      ],
    });
    const rows = screen.getAllByRole("menuitem");
    expect(rows.length).toBeGreaterThan(3);
    for (const row of rows) expect(row.querySelector("svg"), row.textContent ?? "").not.toBeNull();
    const triggers = rows.filter((r) => r.hasAttribute("aria-haspopup"));
    expect(triggers.length).toBeGreaterThanOrEqual(5);
    for (const trigger of triggers) {
      trigger.focus();
      await user.keyboard("{ArrowRight}");
      await waitFor(() => expect(document.querySelector(`[aria-labelledby="${trigger.id}"]`)).not.toBeNull());
      const sub = document.querySelector(`[aria-labelledby="${trigger.id}"]`)!;
      const opts = Array.from(sub.querySelectorAll('[role^="menuitem"]'));
      expect(opts.length, trigger.textContent ?? "").toBeGreaterThan(0);
      for (const opt of opts) expect(opt.querySelector("svg"), opt.textContent ?? "").not.toBeNull();
      await user.keyboard("{ArrowLeft}");
      await waitFor(() => expect(document.querySelector(`[aria-labelledby="${trigger.id}"]`)).toBeNull());
    }
  });
});
