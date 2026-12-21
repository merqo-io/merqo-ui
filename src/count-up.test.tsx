// @vitest-environment jsdom
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CountUp, parseCountable } from "./count-up";

let now = 0;
let frames: FrameRequestCallback[] = [];

function advance(ms: number) {
  now += ms;
  const run = frames;
  frames = [];
  act(() => {
    for (const cb of run) cb(now);
  });
}

function mockMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query.includes("prefers-reduced-motion"),
    addEventListener() {},
    removeEventListener() {},
  }));
}

beforeEach(() => {
  now = 0;
  frames = [];
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
  mockMotion(false);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const shown = (c: HTMLElement) => c.querySelector("[aria-hidden='true']")?.textContent;

describe("parseCountable", () => {
  it("reads prefix, number and suffix and round-trips the formatting", () => {
    const parsed = parseCountable("$1,234.50 left")!;
    expect(parsed.n).toBe(1234.5);
    expect(parsed.format(10)).toBe("$10.00 left");
    expect(parsed.format(1234.5)).toBe("$1,234.50 left");
  });

  it("returns null when there is no number or the formatting would not round-trip", () => {
    expect(parseCountable("n/a")).toBeNull();
    expect(parseCountable("1.234,50")).toBeNull();
  });
});

describe("CountUp", () => {
  it("renders the plain value first, with no duplicate text", () => {
    const { container } = render(<CountUp value="120" />);
    expect(container.textContent).toBe("120");
    expect(shown(container)).toBeUndefined();
  });

  it("counts from the old value to the new one, hides the frames and ends exact", () => {
    const { container, rerender } = render(<CountUp value="100" />);
    rerender(<CountUp value="200" />);
    expect(shown(container)).toBe("100");
    advance(250);
    const mid = Number(shown(container));
    expect(mid).toBeGreaterThan(100);
    expect(mid).toBeLessThan(200);
    expect(container.querySelector(".sr-only")?.textContent).toBe("200");
    advance(1000);
    expect(container.textContent).toBe("200");
    expect(shown(container)).toBeUndefined();
  });

  it("retargets from the number on screen when the value changes mid-count", () => {
    const { container, rerender } = render(<CountUp value="0" />);
    rerender(<CountUp value="100" />);
    advance(250);
    const mid = Number(shown(container));
    expect(mid).toBeGreaterThan(0);
    rerender(<CountUp value="0" />);
    expect(Number(shown(container))).toBe(mid);
    advance(1000);
    expect(container.textContent).toBe("0");
  });

  it("never steps backwards when the first frame timestamp precedes the start", () => {
    const { container, rerender } = render(<CountUp value="0" />);
    rerender(<CountUp value="100" />);
    now = 100;
    const early = frames;
    frames = [];
    act(() => early.forEach((cb) => cb(50)));
    expect(Number(shown(container))).toBeGreaterThanOrEqual(0);
  });

  it("keeps decimals, grouping and affixes while counting", () => {
    const { container, rerender } = render(<CountUp value="$1,000.00" />);
    rerender(<CountUp value="$2,000.00" />);
    advance(250);
    expect(shown(container)).toMatch(/^\$1,\d{3}\.\d{2}$/);
    advance(1000);
    expect(container.textContent).toBe("$2,000.00");
  });

  it("shows the final value at once under reduced motion", () => {
    mockMotion(true);
    const { container, rerender } = render(<CountUp value="100" />);
    rerender(<CountUp value="200" />);
    expect(container.textContent).toBe("200");
    expect(shown(container)).toBeUndefined();
    expect(frames).toHaveLength(0);
  });

  it("swaps without counting when either side has no number", () => {
    const { container, rerender } = render(<CountUp value="n/a" />);
    rerender(<CountUp value="200" />);
    expect(container.textContent).toBe("200");
    expect(frames).toHaveLength(0);
  });

  it("stops its frame loop on unmount", () => {
    const { rerender, unmount } = render(<CountUp value="1" />);
    rerender(<CountUp value="9" />);
    unmount();
    expect(frames).toHaveLength(0);
  });
});
