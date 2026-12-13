import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageContainer } from "./page-container";
import { findPageWidthViolations } from "./page-width-guard";

describe("PageContainer", () => {
  it("defaults to the full width with no max-width", () => {
    render(<PageContainer data-testid="pc">x</PageContainer>);
    const el = screen.getByTestId("pc");
    expect(el.className).toContain("w-full");
    expect(el.className).not.toContain("max-w");
    expect(el.className).not.toContain("mx-auto");
  });

  it("form width centres and caps the container", () => {
    render(
      <PageContainer width="form" data-testid="pc">
        x
      </PageContainer>,
    );
    const el = screen.getByTestId("pc");
    expect(el.className).toContain("mx-auto");
    expect(el.className).toContain("w-full");
    expect(el.className).toContain("max-w-lg");
    expect(el.className).toContain("md:max-w-4xl");
  });

  it("merges className and forwards div props", () => {
    render(
      <PageContainer className="space-y-4" id="main-page" data-testid="pc">
        <span>child</span>
      </PageContainer>,
    );
    const el = screen.getByTestId("pc");
    expect(el.tagName).toBe("DIV");
    expect(el.id).toBe("main-page");
    expect(el.className).toContain("space-y-4");
    expect(el.className).toContain("w-full");
    expect(screen.getByText("child")).toBeTruthy();
  });
});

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
