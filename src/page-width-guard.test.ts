import { describe, expect, it } from "vitest";
import { findPageWidthViolations } from "./page-width-guard";

describe("findPageWidthViolations", () => {
  it("returns nothing for a page that only uses PageContainer", () => {
    const src = `export default function P() {
  return <PageContainer width="form"><Card /></PageContainer>;
}`;
    expect(findPageWidthViolations(src)).toEqual([]);
  });

  it("flags literal max-w classes with their line number", () => {
    const src = `export default function P() {
  return <div className="mx-auto max-w-5xl p-4">x</div>;
}`;
    expect(findPageWidthViolations(src)).toEqual(["line 2: max-w-5xl"]);
  });

  it("flags every variant form of max-w", () => {
    const src = [
      `<div className="lg:max-w-none" />`,
      `<div className="max-w-screen-lg" />`,
      `<div className="md:hover:max-w-4xl" />`,
      `<div className="!max-w-4xl" />`,
      `<div className="[&>div]:max-w-4xl" />`,
    ].join("\n");
    expect(findPageWidthViolations(src)).toEqual([
      "line 1: lg:max-w-none",
      "line 2: max-w-screen-lg",
      "line 3: md:hover:max-w-4xl",
      "line 4: max-w-4xl",
      "line 5: max-w-4xl",
    ]);
  });

  it("flags variant-prefixed and arbitrary max-w values", () => {
    const src = `<div className="md:max-w-4xl" />\n<div className="max-w-[720px]" />`;
    expect(findPageWidthViolations(src)).toEqual([
      "line 1: md:max-w-4xl",
      "line 2: max-w-[720px]",
    ]);
  });

  it("flags max-w passed through a PageContainer className", () => {
    const src = `<PageContainer className="max-w-2xl">x</PageContainer>`;
    expect(findPageWidthViolations(src)).toEqual(["line 1: max-w-2xl"]);
  });

  it("flags max-w in a multi-line PageContainer opening tag", () => {
    const src = `<PageContainer\n  width="form"\n  className="md:max-w-5xl"\n>\n<div className="max-w-xs" />\n</PageContainer>`;
    expect(findPageWidthViolations(src)).toEqual([
      "line 3: md:max-w-5xl",
      "line 5: max-w-xs",
    ]);
  });

  it("does not match look-alike class names", () => {
    expect(findPageWidthViolations(`<div className="min-w-0 xmax-w-2 text-max-w" />`)).toEqual([]);
  });
});
