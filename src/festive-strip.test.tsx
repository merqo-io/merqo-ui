import { act, render } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FestiveStrip } from "./festive-strip";

const animate = vi.fn();
const strip = () => document.querySelector<HTMLElement>('[data-festive="strip"]');
const at = (instant: string) => vi.setSystemTime(new Date(instant));
const animated = () => animate.mock.contexts as Element[];

function reducedMotion(reduce: boolean) {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) => ({ matches: query.includes("reduced-motion") ? reduce : true }) as MediaQueryList,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1000);
  Element.prototype.animate = animate;
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  animate.mockReset();
  localStorage.clear();
  delete (Element.prototype as Partial<Element>).animate;
});

describe("FestiveStrip", () => {
  it("renders nothing at all out of season", () => {
    at("2026-06-01T04:00:00Z");
    const { container } = render(<FestiveStrip />);
    expect(container).toBeEmptyDOMElement();
  });

  it("is decorative, unprintable, untouchable and below the header", () => {
    at("2026-12-02T04:00:00Z");
    render(<FestiveStrip />);
    expect(strip()).toHaveAttribute("aria-hidden", "true");
    expect(strip()).toHaveClass("pointer-events-none", "print:hidden", "sm:h-[38px]");
    expect(strip()!.className).not.toMatch(/\bz-/);
    expect(strip()!.querySelector("svg")).toHaveAttribute("width", "1000");
  });

  it("reserves its height in server HTML when `now` is given, and nothing without", () => {
    at("2026-12-02T04:00:00Z");
    expect(renderToString(<FestiveStrip now="2026-12-02T04:00:00Z" />)).toContain("sm:h-[38px]");
    expect(renderToString(<FestiveStrip />)).toBe("");
  });

  it("draws at 0.82 below the sm breakpoint", () => {
    at("2026-12-02T04:00:00Z");
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: false } as MediaQueryList);
    render(<FestiveStrip />);
    expect(Number(strip()!.querySelector("svg")!.getAttribute("height"))).toBeCloseTo(38 * 0.82);
  });

  it("measures on window resize where ResizeObserver is missing", () => {
    at("2026-12-02T04:00:00Z");
    vi.stubGlobal("ResizeObserver", undefined);
    render(<FestiveStrip />);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(500);
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(strip()!.querySelector("svg")).toHaveAttribute("width", "500");
  });
});

describe("FestiveStrip entrance", () => {
  it("drops in and sways the hanging items once a day", () => {
    at("2026-12-03T04:00:00Z");
    render(<FestiveStrip />).unmount();
    const first = animate.mock.calls.length;
    expect(animated()[0]!.tagName).toBe("svg");
    expect(first).toBeGreaterThan(1);
    expect(animated().slice(1).every((node) => node.matches('[data-festive="sway"]'))).toBe(true);
    render(<FestiveStrip />);
    expect(animate).toHaveBeenCalledTimes(first);
  });

  it("plays again on the next Singapore day", () => {
    at("2026-12-04T04:00:00Z");
    render(<FestiveStrip />).unmount();
    animate.mockReset();
    at("2026-12-04T16:30:00Z");
    render(<FestiveStrip />);
    expect(animate).toHaveBeenCalled();
  });

  it("never animates the flag on its own", () => {
    at("2027-08-02T04:00:00Z");
    render(<FestiveStrip />);
    expect(strip()!.querySelector("[data-flag]")).not.toBeNull();
    expect(animated().some((node) => node.closest("[data-flag]") || (node.tagName !== "svg" && node.querySelector("[data-flag]")))).toBe(false);
  });

  it("does not move under reduced motion", () => {
    at("2026-12-05T04:00:00Z");
    reducedMotion(true);
    render(<FestiveStrip />);
    expect(animate).not.toHaveBeenCalled();
    expect(localStorage.getItem("merqo:festive-entrance")).toBeNull();
  });

  it("plays at most once per page when storage is blocked", () => {
    at("2026-12-06T04:00:00Z");
    for (const method of ["getItem", "setItem"] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new Error("blocked");
      });
    }
    render(<FestiveStrip />).unmount();
    const first = animate.mock.calls.length;
    expect(first).toBeGreaterThan(0);
    render(<FestiveStrip />);
    expect(animate).toHaveBeenCalledTimes(first);
  });

  it("copes without element.animate", () => {
    at("2026-12-07T04:00:00Z");
    delete (Element.prototype as Partial<Element>).animate;
    render(<FestiveStrip />);
    expect(strip()!.querySelector("svg")).not.toBeNull();
  });

  it("animates the garland once under StrictMode's doubled effects", () => {
    at("2026-12-08T04:00:00Z");
    render(<FestiveStrip />, { wrapper: StrictMode });
    expect(animated().filter((node) => node.tagName === "svg")).toHaveLength(1);
  });
});
