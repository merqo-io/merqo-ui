import { act, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as calendar from "./festive-calendar";
import { useFestival, useFestiveSwitch } from "./use-festival";

const CHRISTMAS = "2026-12-10T04:00:00Z";

function Probe({ now }: { now?: string }) {
  return <p data-testid="festival">{useFestival(now) ?? "none"}</p>;
}

function Toggle() {
  const { running, off, setOff } = useFestiveSwitch();
  return (
    <button type="button" onClick={() => setOff(!off)}>
      {running ?? "none"} {off ? "off" : "on"}
    </button>
  );
}

const festival = () => screen.getByTestId("festival").textContent;
const at = (instant: string) => vi.setSystemTime(new Date(instant));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  at(CHRISTMAS);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  localStorage.clear();
  document.body.innerHTML = "";
});

describe("useFestival", () => {
  it("follows the device clock after hydration", () => {
    render(<Probe />);
    expect(festival()).toBe("christmas");
  });

  it("renders nothing on the server without `now`", () => {
    expect(renderToString(<Probe />)).toContain("none");
  });

  it("renders the run of `now` on the server, whatever the server clock says", () => {
    at("2026-06-01T00:00:00Z");
    expect(renderToString(<Probe now={CHRISTMAS} />)).toContain("christmas");
  });

  it.each([undefined, CHRISTMAS])("hydrates without a mismatch when `now` is %s", async (now) => {
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(<Probe now={now} />);
    const onRecoverableError = vi.fn();
    const error = vi.spyOn(console, "error");
    at("2027-01-30T04:00:00Z");
    await act(async () => {
      hydrateRoot(container, <Probe now={now} />, { onRecoverableError });
    });
    expect(container.textContent).toBe("chinese-new-year");
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it.each([
    ["2026-11-30T15:59:59Z", "none"],
    ["2026-11-30T16:00:00Z", "christmas"],
    ["2026-12-26T15:59:59Z", "christmas"],
    ["2026-12-26T16:00:00Z", "none"],
  ])("uses Singapore days from another timezone: %s is %s", (instant, expected) => {
    vi.stubEnv("TZ", "America/Los_Angeles");
    at(instant);
    render(<Probe />);
    expect(festival()).toBe(expected);
  });

  it("drops the run when a tab left open becomes visible again", () => {
    render(<Probe />);
    at("2026-12-28T04:00:00Z");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(festival()).toBe("none");
  });

  it.each(["2026-06-30T04:00:00Z", "2026-10-01T04:00:00Z"])(
    "never shows the national flag's festival outside July to September (%s)",
    (instant) => {
      vi.spyOn(calendar, "festivalOn").mockReturnValue("national-day");
      at(instant);
      render(<Probe />);
      expect(festival()).toBe("none");
      expect(renderToString(<Probe now={instant} />)).toContain("none");
    },
  );
});

describe("the off switch", () => {
  it("turns every mounted reader off and on at once", () => {
    render(
      <>
        <Probe />
        <Toggle />
      </>,
    );
    act(() => screen.getByRole("button").click());
    expect(festival()).toBe("none");
    expect(screen.getByRole("button")).toHaveTextContent("christmas off");
    act(() => screen.getByRole("button").click());
    expect(festival()).toBe("christmas");
  });

  it("follows a change made in another tab", () => {
    render(<Probe />);
    localStorage.setItem("merqo:festive-off", "true");
    act(() => {
      window.dispatchEvent(new StorageEvent("storage"));
    });
    expect(festival()).toBe("none");
  });

  it("still works when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(
      <>
        <Probe />
        <Toggle />
      </>,
    );
    act(() => screen.getByRole("button").click());
    expect(festival()).toBe("none");
    act(() => screen.getByRole("button").click());
    expect(festival()).toBe("christmas");
  });
});
