import { describe, it, expect, vi } from "vitest";
import { rawErrorText, runOnce } from "./auth-form-utils";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("runOnce", () => {
  it("ignores a second call while the first is in flight", async () => {
    const inflight = { current: false };
    let release: () => void = () => {};
    const run = vi.fn(() => new Promise<void>((resolve) => (release = resolve)));
    runOnce(inflight, run, "a");
    runOnce(inflight, run, "b");
    expect(run).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledWith("a");
    release();
    await flush();
    expect(inflight.current).toBe(false);
    runOnce(inflight, run, "c");
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("clears the guard after an ordinary failure", async () => {
    const inflight = { current: false };
    runOnce(inflight, () => Promise.reject(new Error("boom")), null);
    expect(inflight.current).toBe(true);
    await flush();
    expect(inflight.current).toBe(false);
  });

  it("keeps the guard set after a redirect", async () => {
    const inflight = { current: false };
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;replace;/x;307;" });
    runOnce(inflight, () => Promise.reject(redirect), null);
    await flush();
    expect(inflight.current).toBe(true);
  });
});

describe("rawErrorText", () => {
  it("returns a non-empty string as is", () => {
    expect(rawErrorText("bad")).toBe("bad");
  });
  it("returns null for an empty string", () => {
    expect(rawErrorText("")).toBeNull();
  });
  it("prefers code over message", () => {
    expect(rawErrorText({ code: "weak_password", message: "Too weak" })).toBe("weak_password");
  });
  it("falls back to message when code is empty or not a string", () => {
    expect(rawErrorText({ code: "", message: "Too weak" })).toBe("Too weak");
    expect(rawErrorText({ code: 42, message: "Too weak" })).toBe("Too weak");
  });
  it("reads an Error message", () => {
    expect(rawErrorText(new Error("oops"))).toBe("oops");
  });
  it.each([null, undefined, 3, true, {}, { message: "" }, { code: "", message: 5 }])(
    "returns null for %j",
    (value) => {
      expect(rawErrorText(value)).toBeNull();
    },
  );
});
