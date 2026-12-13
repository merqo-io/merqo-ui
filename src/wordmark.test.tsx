import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Wordmark } from "./wordmark";
import type { AppLinkProps } from "./app-link";

describe("Wordmark", () => {
  it("renders the kit letters in a span at the md size by default", () => {
    render(<Wordmark>Q<b>Kit</b></Wordmark>);
    const mark = screen.getByText("Kit").parentElement as HTMLElement;
    expect(mark.tagName).toBe("SPAN");
    expect(mark).toHaveClass("text-xl", "font-display");
    expect(mark).not.toHaveAttribute("aria-label");
  });

  it.each([
    ["sm", "text-lg"],
    ["md", "text-xl"],
    ["lg", "text-2xl"],
    ["xl", "text-3xl"],
  ] as const)("maps size %s to %s", (size, cls) => {
    render(<Wordmark size={size}>Mark</Wordmark>);
    expect(screen.getByText("Mark")).toHaveClass(cls);
  });

  it("wraps the mark in a touch-sized link when href is given", () => {
    render(<Wordmark href="/">Mark</Wordmark>);
    const link = screen.getByRole("link", { name: "Mark" });
    expect(link).toHaveAttribute("href", "/");
    expect(link).toHaveClass("min-h-11", "inline-flex");
  });

  it("expands a kit slug label to its display name", () => {
    render(
      <Wordmark href="/" label="qkit">
        <span aria-hidden="true">q</span>
      </Wordmark>,
    );
    expect(screen.getByRole("link", { name: "QKit" })).toBeInTheDocument();
  });

  it("keeps a label that is not a kit slug as given, on the span too", () => {
    render(<Wordmark label="Acme Co">A</Wordmark>);
    expect(screen.getByLabelText("Acme Co")).toHaveTextContent("A");
  });

  it("uses the LinkComponent and merges className", () => {
    const Custom = ({ href, children, ...rest }: AppLinkProps) => (
      <a href={href} data-custom="yes" {...rest}>
        {children}
      </a>
    );
    render(
      <Wordmark href="/home" LinkComponent={Custom} className="extra">
        Mark
      </Wordmark>,
    );
    const link = screen.getByRole("link", { name: "Mark" });
    expect(link).toHaveAttribute("data-custom", "yes");
    expect(link).toHaveClass("extra");
  });
});
