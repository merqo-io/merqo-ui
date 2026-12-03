import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ProMark, ProTeaserLine } from "./pro-teaser";

describe("ProMark", () => {
  it("is a non-interactive span reading Pro by default", () => {
    render(<ProMark />);
    expect(screen.getByText("Pro").tagName).toBe("SPAN");
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("takes a custom label", () => {
    render(<ProMark label="Plus" />);
    expect(screen.getByText("Plus")).toBeInTheDocument();
  });
});

describe("ProTeaserLine", () => {
  it("links to the supplied href with default copy", () => {
    render(<ProTeaserLine href="/dashboard/plan">Custom colours</ProTeaserLine>);
    expect(screen.getByText("Custom colours")).toBeInTheDocument();
    expect(screen.getByText("Pro")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Unlock with Pro" })).toHaveAttribute(
      "href",
      "/dashboard/plan",
    );
  });

  it("uses a supplied link component and link label", () => {
    const Custom = (p: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
      <a data-custom="1" {...p} />
    );
    render(
      <ProTeaserLine href="/plan" LinkComponent={Custom} linkLabel="See Pro" markLabel="Plus">
        More
      </ProTeaserLine>,
    );
    const link = screen.getByRole("link", { name: "See Pro" });
    expect(link).toHaveAttribute("data-custom", "1");
    expect(screen.getByText("Plus")).toBeInTheDocument();
  });

  it("is exported from the package root", async () => {
    const root = await import("./index");
    expect(root.ProTeaserLine).toBe(ProTeaserLine);
    expect(root.ProMark).toBe(ProMark);
  });
});
