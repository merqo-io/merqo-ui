// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { readStored, removeStored, writeStored } from "./stored-value";

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe("stored values", () => {
  it("round-trips JSON and removes", () => {
    expect(writeStored("k", { a: 1 })).toBe(true);
    expect(readStored<{ a: number }>("k")).toEqual({ a: 1 });
    removeStored("k");
    expect(readStored("k")).toBeNull();
  });
  it("returns null for bad JSON or a rejecting parse", () => {
    localStorage.setItem("k", "{oops");
    expect(readStored("k")).toBeNull();
    writeStored("k", 5);
    expect(
      readStored("k", (r) => (typeof r === "string" ? r : null)),
    ).toBeNull();
    expect(readStored("k", (r) => (typeof r === "number" ? r * 2 : null))).toBe(
      10,
    );
  });
  it("uses the storage param", () => {
    writeStored("s", 1, sessionStorage);
    expect(localStorage.getItem("s")).toBeNull();
    expect(readStored("s", undefined, sessionStorage)).toBe(1);
  });
  it("never throws when storage is blocked", () => {
    const boom = () => {
      throw new Error("blocked");
    };
    const blocked = {
      getItem: boom,
      setItem: boom,
      removeItem: boom,
    } as unknown as Storage;
    expect(readStored("k", undefined, blocked)).toBeNull();
    expect(writeStored("k", 1, blocked)).toBe(false);
    expect(() => removeStored("k", blocked)).not.toThrow();
  });
});
