import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageContainer } from "./page-container";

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
