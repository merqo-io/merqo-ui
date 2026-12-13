import { describe, it, expect, vi, afterEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RelativeTimestamp } from "./timestamp-relative";

const ISO = "2026-11-07T01:30:00.000Z";
const NOW = new Date("2026-11-07T04:30:00.000Z");
const EXACT = "7 Nov 2026, 9:30 am";

afterEach(() => {
  vi.useRealTimers();
});

describe("RelativeTimestamp with a fixed now", () => {
  it("shows the relative text with the exact time in the accessible name", () => {
    render(<RelativeTimestamp value={ISO} isoString={ISO} now={NOW} />);
    const el = screen.getByRole("button", { name: `3h ago, ${EXACT}` });
    expect(el.tagName).toBe("TIME");
    expect(el).toHaveAttribute("datetime", ISO);
    expect(el).toHaveTextContent("3h ago");
    expect(el).toHaveAttribute("tabindex", "0");
  });

  it("reveals the exact time on touch and closes it again", async () => {
    const user = userEvent.setup();
    render(<RelativeTimestamp value={ISO} isoString={ISO} now={NOW} />);
    const el = screen.getByRole("button");
    expect(screen.queryByText(EXACT)).not.toBeInTheDocument();
    await user.pointer({ keys: "[TouchA]", target: el });
    expect(await screen.findByText(EXACT)).toBeInTheDocument();
    await user.pointer({ keys: "[TouchA]", target: el });
    expect(screen.queryByText(EXACT)).not.toBeInTheDocument();
  });

  it("toggles with Enter, and with Space on key up", async () => {
    const user = userEvent.setup();
    render(<RelativeTimestamp value={ISO} isoString={ISO} now={NOW} />);
    screen.getByRole("button").focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByText(EXACT)).toBeInTheDocument();
    await user.keyboard("{Enter}");
    expect(screen.queryByText(EXACT)).not.toBeInTheDocument();
    await user.keyboard(" ");
    expect(await screen.findByText(EXACT)).toBeInTheDocument();
  });

  it("merges a className onto the time element", () => {
    render(<RelativeTimestamp value={ISO} isoString={ISO} now={NOW} className="text-xs" />);
    expect(screen.getByRole("button")).toHaveClass("text-xs", "tabular-nums");
  });
});

describe("RelativeTimestamp with the shared clock", () => {
  it("updates when the minute tick fires and stops ticking once unmounted", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-07T01:35:00.000Z"));
    const { unmount } = render(<RelativeTimestamp value={ISO} isoString={ISO} />);
    expect(screen.getByRole("button")).toHaveTextContent("5m ago");
    act(() => {
      vi.advanceTimersByTime(60_000 * 6);
    });
    expect(screen.getByRole("button")).toHaveTextContent("11m ago");
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("pauses while the tab is hidden and catches up on return", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-07T01:35:00.000Z"));
    render(<RelativeTimestamp value={ISO} isoString={ISO} />);
    const hidden = vi.spyOn(document, "hidden", "get");

    hidden.mockReturnValue(true);
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(vi.getTimerCount()).toBe(0);

    act(() => {
      vi.setSystemTime(new Date("2026-11-07T03:35:00.000Z"));
    });
    hidden.mockReturnValue(false);
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(screen.getByRole("button")).toHaveTextContent("2h ago");
    expect(vi.getTimerCount()).toBe(1);
    hidden.mockRestore();
  });
});
