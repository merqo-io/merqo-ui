import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { SCREEN_SCALE_STEPS, useScreenScale } from "./use-screen-scale";

const BOARD = "test:scale:board";
const DISPLAY = "test:scale:display";
const OWN_A = "test:scale:own-a";
const OWN_B = "test:scale:own-b";
const DEFAULT_KEY = "test:scale:default";

describe("useScreenScale", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.style.fontSize = "";
  });
  afterEach(() => {
    window.localStorage.clear();
  });

  it("defaults to 1 and leaves the root font size at 100%", () => {
    const { result } = renderHook(() => useScreenScale(BOARD));
    expect(result.current.percent).toBe(100);
    expect(document.documentElement.style.fontSize).toBe("");
  });

  it("steps up and down and applies the root font size", () => {
    const { result } = renderHook(() => useScreenScale(BOARD));
    act(() => result.current.increase());
    expect(result.current.percent).toBe(115);
    expect(document.documentElement.style.fontSize).toBe("115%");
    act(() => result.current.decrease());
    act(() => result.current.decrease());
    expect(result.current.percent).toBe(90);
  });

  it("clamps at both ends", () => {
    const { result } = renderHook(() => useScreenScale(BOARD));
    for (let i = 0; i < SCREEN_SCALE_STEPS.length + 2; i++) {
      act(() => result.current.increase());
    }
    expect(result.current.percent).toBe(200);
    expect(result.current.canIncrease).toBe(false);
    for (let i = 0; i < SCREEN_SCALE_STEPS.length + 2; i++) {
      act(() => result.current.decrease());
    }
    expect(result.current.percent).toBe(50);
    expect(result.current.canDecrease).toBe(false);
  });

  it("resets to 1", () => {
    const { result } = renderHook(() => useScreenScale(BOARD));
    act(() => result.current.increase());
    act(() => result.current.reset());
    expect(result.current.percent).toBe(100);
    expect(window.localStorage.getItem(BOARD)).toBe("1");
  });

  it("sets a known step and ignores unknown scales", () => {
    const { result } = renderHook(() => useScreenScale(BOARD));
    act(() => result.current.set(1.3));
    expect(result.current.percent).toBe(130);
    act(() => result.current.set(1.2));
    expect(result.current.percent).toBe(130);
    expect(window.localStorage.getItem(BOARD)).toBe("1.3");
  });

  it("restores the stored value after a remount", () => {
    const first = renderHook(() => useScreenScale(DISPLAY));
    act(() => first.result.current.increase());
    act(() => first.result.current.increase());
    first.unmount();
    const second = renderHook(() => useScreenScale(DISPLAY));
    expect(second.result.current.percent).toBe(130);
  });

  it("restores the root font size on unmount", () => {
    document.documentElement.style.fontSize = "16px";
    const { result, unmount } = renderHook(() => useScreenScale(BOARD));
    act(() => result.current.increase());
    unmount();
    expect(document.documentElement.style.fontSize).toBe("16px");
  });

  it.each(["abc", "3", "1.2", "", "NaN", "-1"])(
    "falls back to 1 for the stored value %j",
    (bad) => {
      window.localStorage.setItem(BOARD, bad);
      const { result } = renderHook(() => useScreenScale(BOARD));
      expect(result.current.percent).toBe(100);
    },
  );

  it("keeps screens with different keys independent", () => {
    const display = renderHook(() => useScreenScale(DISPLAY));
    act(() => display.result.current.increase());
    expect(window.localStorage.getItem(DISPLAY)).toBe("1.15");
    expect(window.localStorage.getItem(BOARD)).toBeNull();
    display.unmount();
    const board = renderHook(() => useScreenScale(BOARD));
    expect(board.result.current.percent).toBe(100);
  });

  it("still works when storage throws", () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new Error("blocked");
    };
    try {
      const { result } = renderHook(() => useScreenScale(BOARD));
      act(() => result.current.increase());
      expect(result.current.percent).toBe(115);
    } finally {
      Storage.prototype.setItem = original;
    }
  });

  it("follows a change written by another tab", () => {
    const key = "test:scale:other-tab";
    const { result } = renderHook(() => useScreenScale(key));
    act(() => {
      window.localStorage.setItem(key, "1.5");
      window.dispatchEvent(new StorageEvent("storage", { key }));
    });
    expect(result.current.percent).toBe(150);
  });

  it("leaves a root size set by the page alone at 100%", () => {
    const key = "test:scale:fresh-" + Math.random();
    document.documentElement.style.fontSize = "18px";
    const { unmount } = renderHook(() => useScreenScale(key));
    expect(document.documentElement.style.fontSize).toBe("18px");
    unmount();
    expect(document.documentElement.style.fontSize).toBe("18px");
  });

  it("removes the size it set when it returns to 100%", () => {
    const key = "test:scale:fresh-" + Math.random();
    const { result } = renderHook(() => useScreenScale(key));
    act(() => result.current.increase());
    act(() => result.current.reset());
    expect(document.documentElement.style.fontSize).toBe("");
  });

  it("does nothing for a null key", () => {
    const { result } = renderHook(() => useScreenScale(null));
    act(() => result.current.increase());
    expect(result.current.percent).toBe(100);
    expect(document.documentElement.style.fontSize).toBe("");
  });

  describe("root ownership", () => {
    const size = () => document.documentElement.style.fontSize;

    it("restores the original root size when a single instance unmounts", () => {
      document.documentElement.style.fontSize = "110%";
      window.localStorage.setItem(OWN_A, "1.3");
      const { unmount } = renderHook(() => useScreenScale(OWN_A));
      expect(size()).toBe("130%");
      unmount();
      expect(size()).toBe("110%");
    });

    it.each([
      ["first mounted first", 0],
      ["last mounted first", 1],
    ])("ends at the original value with two instances, unmounting %s", (_n, first) => {
      document.documentElement.style.fontSize = "100%";
      window.localStorage.setItem(OWN_A, "1.3");
      window.localStorage.setItem(OWN_B, "1.5");
      const hooks = [
        renderHook(() => useScreenScale(OWN_A)),
        renderHook(() => useScreenScale(OWN_B)),
      ];
      expect(size()).toBe("150%");
      hooks[first].unmount();
      hooks[1 - first].unmount();
      expect(size()).toBe("100%");
    });

    it("re-applies the remaining instance when the top one unmounts", () => {
      window.localStorage.setItem(OWN_A, "1.3");
      window.localStorage.setItem(OWN_B, "1.5");
      const a = renderHook(() => useScreenScale(OWN_A));
      const b = renderHook(() => useScreenScale(OWN_B));
      expect(size()).toBe("150%");
      b.unmount();
      expect(size()).toBe("130%");
      a.unmount();
      expect(size()).toBe("");
    });

    it("releases ownership when an instance returns to 100%", () => {
      window.localStorage.setItem(OWN_A, "1.3");
      const a = renderHook(() => useScreenScale(OWN_A));
      const b = renderHook(() => useScreenScale(OWN_B));
      act(() => b.result.current.set(1.5));
      expect(size()).toBe("150%");
      act(() => b.result.current.reset());
      expect(size()).toBe("130%");
      a.unmount();
      expect(size()).toBe("");
      b.unmount();
      expect(size()).toBe("");
    });

    it("handles two instances on the same key", () => {
      const a = renderHook(() => useScreenScale(OWN_A));
      const b = renderHook(() => useScreenScale(OWN_A));
      act(() => a.result.current.set(1.5));
      expect(b.result.current.percent).toBe(150);
      expect(size()).toBe("150%");
      a.unmount();
      expect(size()).toBe("150%");
      b.unmount();
      expect(size()).toBe("");
    });
  });

  it("exposes the new small steps", () => {
    expect(SCREEN_SCALE_STEPS[0]).toBe(0.5);
    expect(SCREEN_SCALE_STEPS).toEqual(expect.arrayContaining([0.6, 0.85]));
    expect(SCREEN_SCALE_STEPS[SCREEN_SCALE_STEPS.length - 1]).toBe(2);
  });

  describe("defaultScale", () => {
    it("is used when nothing is stored and applied to the root", () => {
      const { result } = renderHook(() => useScreenScale(DEFAULT_KEY, { defaultScale: 0.6 }));
      expect(result.current.percent).toBe(60);
      expect(result.current.isDefault).toBe(true);
      expect(document.documentElement.style.fontSize).toBe("60%");
    });

    it("falls back to the default for an invalid stored value", () => {
      window.localStorage.setItem(DEFAULT_KEY, "1.2");
      const { result } = renderHook(() => useScreenScale(DEFAULT_KEY, { defaultScale: 0.85 }));
      expect(result.current.percent).toBe(85);
    });

    it("keeps a valid stored value over the default", () => {
      window.localStorage.setItem(DEFAULT_KEY, "1.5");
      const { result } = renderHook(() => useScreenScale(DEFAULT_KEY, { defaultScale: 0.6 }));
      expect(result.current.percent).toBe(150);
      expect(result.current.isDefault).toBe(false);
    });

    it("resets to the default", () => {
      const { result } = renderHook(() => useScreenScale(DEFAULT_KEY, { defaultScale: 0.6 }));
      act(() => result.current.increase());
      act(() => result.current.reset());
      expect(result.current.percent).toBe(60);
      expect(window.localStorage.getItem(DEFAULT_KEY)).toBe("0.6");
    });
  });
});
