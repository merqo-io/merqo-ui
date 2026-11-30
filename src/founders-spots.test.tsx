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

  it("shows spots and the Singapore end date when closes_at is set", () => {
    render(<FoundersSpots founders={OPEN} />);
    expect(screen.getByText("19 of 20 spots left")).toBeTruthy();
    // 16:00Z on 1 Mar is already 2 Mar in Singapore.
    expect(screen.getByText("Ends 2 Mar 2027 or when spots run out")).toBeTruthy();
  });

  it("falls back to the first-vendors line when closes_at is null", () => {
    render(<FoundersSpots founders={{ ...OPEN, closes_at: null }} />);
    expect(screen.getByText("For the first 20 vendors")).toBeTruthy();
  });
});
