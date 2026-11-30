// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useMediaQuery } from "./use-media-query";

function mockMatchMedia(matches: boolean) {
  let listener: (() => void) | undefined;
  const mq = {
    matches,
    addEventListener: vi.fn((_: string, l: () => void) => {
      listener = l;
    }),
    removeEventListener: vi.fn(),
  };
  window.matchMedia = vi.fn(() => mq) as unknown as typeof window.matchMedia;
  return { mq, fire: () => listener?.() };
}

afterEach(() => vi.restoreAllMocks());

describe("useMediaQuery", () => {
  it("reads the match, follows change events and unsubscribes", () => {
    const { mq, fire } = mockMatchMedia(false);
    const { result, unmount } = renderHook(() =>
      useMediaQuery("(min-width: 1px)"),
    );
    expect(result.current).toBe(false);
    mq.matches = true;
    act(() => fire());
    expect(result.current).toBe(true);
    unmount();
    expect(mq.removeEventListener).toHaveBeenCalled();
  });
  it("renders false on the server", () => {
    mockMatchMedia(true);
    function Probe() {
      return createElement(
        "span",
        null,
        String(useMediaQuery("(min-width: 1px)")),
      );
    }
    expect(renderToString(createElement(Probe))).toContain("false");
  });
});
