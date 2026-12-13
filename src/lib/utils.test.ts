import { describe, it, expect } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("joins class names and drops falsy values", () => {
    expect(cn("a", false, null, undefined, "b")).toBe("a b");
  });
  it("supports conditional objects and arrays", () => {
    expect(cn(["a", { b: true, c: false }])).toBe("a b");
  });
  it("lets the later conflicting Tailwind class win", () => {
    expect(cn("p-2 text-sm", "p-4")).toBe("text-sm p-4");
  });
  it("returns an empty string for no input", () => {
    expect(cn()).toBe("");
  });
});
