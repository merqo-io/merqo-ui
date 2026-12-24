import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccountMenu, type AccountMenuProps } from "./account-menu";
import { FestiveMotif } from "./festive-motif";

const props: AccountMenuProps = {
  vendor: { name: "Ah Seng" },
  signOutAction: async () => {},
  getHelp: { type: "mailto", address: "help@example.com" },
  onFeedbackSubmit: async () => {},
};

async function openMenu(extra: Partial<AccountMenuProps>) {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  render(
    <>
      <AccountMenu {...props} {...extra} />
      <span data-testid="motif">
        <FestiveMotif />
      </span>
    </>,
  );
  await user.pointer({ keys: "[TouchA]", target: screen.getByRole("button", { name: /Ah Seng|account/i }) });
  return user;
}

const row = () => screen.queryByRole("menuitem", { name: /Festive decorations/ });
const motif = () => screen.getByTestId("motif").querySelector("svg");

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date("2026-12-10T04:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
  act(() => {
    window.dispatchEvent(new StorageEvent("storage"));
  });
});

describe("AccountMenu festive switch", () => {
  it("is opt-in", async () => {
    await openMenu({});
    expect(row()).toBeNull();
  });

  it("is hidden when no festival is running", async () => {
    vi.setSystemTime(new Date("2026-06-01T04:00:00Z"));
    await openMenu({ festiveSwitch: true });
    expect(screen.getByRole("menuitem", { name: /Theme/ })).toBeInTheDocument();
    expect(row()).toBeNull();
  });

  it("offers Subtle, Colour and Off in that order, by touch", async () => {
    const user = await openMenu({ festiveSwitch: true });
    const tap = (target: Element) => user.pointer({ keys: "[TouchA]", target });
    const choice = (name: string) => screen.getByRole("menuitemradio", { name });
    expect(row()).toHaveTextContent("Festive decorations · Subtle");
    await tap(row()!);
    await screen.findByRole("menuitemradio", { name: "Off" });
    expect(screen.getAllByRole("menuitemradio").map((node) => node.textContent)).toEqual(["Subtle", "Colour", "Off"]);
    expect(choice("Subtle")).toBeChecked();
    await tap(choice("Off"));
    expect(motif()).toBeNull();
    expect(row()).toHaveTextContent("Festive decorations · Off");
    await tap(choice("Colour"));
    expect(motif()).not.toBeNull();
    expect(row()).toHaveTextContent("Festive decorations · Colour");
    expect(localStorage.getItem("merqo:festive-look")).toBe('"colour"');
    await tap(choice("Subtle"));
    expect(choice("Subtle")).toBeChecked();
    expect(row()).toHaveTextContent("Festive decorations · Subtle");
  });

  it("can be changed by keyboard", async () => {
    const user = await openMenu({ festiveSwitch: true });
    act(() => row()!.focus());
    await user.keyboard("{ArrowRight}");
    await screen.findByRole("menuitemradio", { name: "Off" });
    await user.keyboard("{ArrowDown}{Enter}");
    expect(row()).toHaveTextContent("Festive decorations · Colour");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(row()).toHaveTextContent("Festive decorations · Off");
  });
});
