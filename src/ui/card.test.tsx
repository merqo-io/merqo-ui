import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Card } from "./card";

describe("Card", () => {
  it("is flat: a border, radius and padding, no shadow", () => {
    const { container } = render(<Card>Body</Card>);
    const tokens = (container.firstChild as HTMLElement).className.split(" ");
    expect(tokens).toEqual(expect.arrayContaining(["rounded-xl", "border", "py-6"]));
    expect(tokens.filter((token) => /(^|:)shadow(-|$)/.test(token))).toEqual([]);
  });
});
