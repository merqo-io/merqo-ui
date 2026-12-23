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

  it("turns decorations off and back on by touch", async () => {
    const user = await openMenu({ festiveSwitch: true });
    expect(row()).toHaveTextContent("Festive decorations · On");
    expect(motif()).not.toBeNull();
    await user.pointer({ keys: "[TouchA]", target: row()! });
    await user.pointer({ keys: "[TouchA]", target: await screen.findByRole("menuitemradio", { name: "Off" }) });
    expect(motif()).toBeNull();
    expect(row()).toHaveTextContent("Festive decorations · Off");
    await user.pointer({ keys: "[TouchA]", target: screen.getByRole("menuitemradio", { name: "On" }) });
    expect(motif()).not.toBeNull();
  });
});
