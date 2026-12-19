import * as React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { FoundersSpots } from "./founders-spots";

const OPEN = {
  cap: 20,
  spots_left: 19,
  closes_at: "2027-03-01T16:00:00Z",
  open: true,
};

describe("FoundersSpots", () => {
  it.each([
    ["missing", undefined],
    ["null", null],
    ["closed", { ...OPEN, open: false }],
    ["sold out", { ...OPEN, spots_left: 0 }],
  ])("renders nothing when %s", (_label, founders) => {
    const { container } = render(<FoundersSpots founders={founders} />);
    expect(container.firstChild).toBeNull();
  });

  it("shows only Limited spots, never a count, cap, first or date", () => {
    const { container } = render(<FoundersSpots founders={OPEN} />);
    expect(screen.getByText("Limited spots")).toBeTruthy();
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/spots left|of 20|first|Ends|2027|\d/i);
  });

  it("shows the same line when closes_at is null", () => {
    render(<FoundersSpots founders={{ ...OPEN, closes_at: null }} />);
    expect(screen.getByText("Limited spots")).toBeTruthy();
    expect(screen.queryByText(/first|spots left/i)).toBeNull();
  });
});
