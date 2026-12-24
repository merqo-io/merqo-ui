import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Festival } from "../festive-calendar";
import { FestivePatternArt } from "./pattern-art";
import { TONE_CSS, toneShare } from "./tone";

const FESTIVALS: Festival[] = ["chinese-new-year", "hari-raya-puasa", "national-day", "deepavali", "christmas"];

describe.each(FESTIVALS)("toned pattern: %s", (festival) => {
  it("gives every fill and stroke a tone rule", () => {
    const { container } = render(<FestivePatternArt festival={festival} id="p" tone />);
    const painted = [...container.querySelectorAll("pattern *")].flatMap((node) =>
      ["fill", "stroke"].flatMap((name) => {
        const value = node.getAttribute(name);
        return value && value !== "none" ? [`[data-festive-tone] [${name}="${value}"]{${name}:color-mix(`] : [];
      }),
    );
    expect(painted.length).toBeGreaterThan(0);
    expect(painted.filter((rule) => !TONE_CSS.includes(rule))).toEqual([]);
  });

  it("draws the same shapes and attributes as the colour pattern", () => {
    const art = (tone: boolean) => {
      const { container } = render(<FestivePatternArt festival={festival} id="p" tone={tone} />);
      return container.querySelector("pattern")!.innerHTML;
    };
    expect(art(true)).toBe(art(false));
  });
});

describe("toneShare", () => {
  it("gives darker artwork more of the foreground, within a quiet range", () => {
    expect(toneShare("#000")).toBeGreaterThan(toneShare("#d3202f"));
    expect(toneShare("#d3202f")).toBeGreaterThan(toneShare("#e0a526"));
    expect(toneShare("#e0a526")).toBeGreaterThan(toneShare("#fff"));
    expect(toneShare("#fff")).toBeGreaterThan(0);
    expect(toneShare("#000")).toBeLessThan(35);
  });
});
