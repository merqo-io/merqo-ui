import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ClosingCall } from "./closing-call";

describe("ClosingCall", () => {
  it("renders the heading as an h2 with the line, action and aside beside it", () => {
    render(
      <ClosingCall
        heading="Ready to start?"
        line="Free for your first month."
        action={<a href="/signup">Sign up</a>}
        aside={<p>Aside content</p>}
      />,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Ready to start?" })).toBeInTheDocument();
    expect(screen.getByText("Free for your first month.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign up" })).toHaveAttribute("href", "/signup");
    expect(screen.getByText("Aside content")).toBeInTheDocument();
  });

  it("keeps the action under the copy column and the aside in its own column", () => {
    render(
      <ClosingCall
        heading="H"
        line="L"
        action={<button type="button">Go</button>}
        aside={<p>Side</p>}
      />,
    );
    const copyColumn = screen.getByRole("heading", { level: 2 }).parentElement as HTMLElement;
    expect(copyColumn).toContainElement(screen.getByRole("button", { name: "Go" }));
    expect(copyColumn).not.toContainElement(screen.getByText("Side"));
  });
});
