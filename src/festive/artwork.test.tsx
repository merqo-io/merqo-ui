import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Festival } from "../festive-calendar";
import { FestiveMotifArt } from "./motif-art";
import { FestivePatternArt } from "./pattern-art";
import { FestiveStripArt } from "./strip-art";

const UNITS: Record<Festival, number> = {
  "chinese-new-year": 138,
  "hari-raya-puasa": 128,
  "national-day": 178,
  deepavali: 122,
  christmas: 140,
};
const FESTIVALS = Object.keys(UNITS) as Festival[];

const svgOf = (element: React.ReactElement) => render(element).container.querySelector("svg")!;

const badAttributes = (svg: Element) =>
  [svg, ...svg.querySelectorAll("*")].flatMap((node) =>
    [...node.attributes].filter((a) => /NaN|Infinity|undefined/.test(a.value)).map((a) => `${node.tagName} ${a.name}`),
  );

const everything = (festival: Festival) => (
  <>
    <FestiveStripArt festival={festival} width={360} />
    <FestivePatternArt festival={festival} id="p" />
    <FestiveMotifArt festival={festival} />
  </>
);

describe.each(FESTIVALS)("festive artwork: %s", (festival) => {
  it("draws all three pieces, hidden from assistive tech", () => {
    const { container } = render(everything(festival));
    const svgs = container.querySelectorAll(":scope > svg");
    expect(svgs).toHaveLength(3);
    for (const svg of svgs) {
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg.querySelector("path, circle, rect, ellipse")).not.toBeNull();
      expect(badAttributes(svg)).toEqual([]);
    }
  });

  it.each([360, 1200])("fits a whole number of strip units in %ipx", (width) => {
    const svg = svgOf(<FestiveStripArt festival={festival} width={width} />);
    expect(svg).toHaveAttribute("width", String(width));
    expect(svg).toHaveAttribute("height", "38");
    expect(svg).toHaveAttribute("viewBox", `0 0 ${width} 38`);
    const units = svg.querySelectorAll("[data-strip-unit]");
    expect(units).toHaveLength(Math.round(width / UNITS[festival]));
    expect(badAttributes(svg)).toEqual([]);
  });

  it("scales the strip without stretching it", () => {
    const svg = svgOf(<FestiveStripArt festival={festival} width={360} scale={2} />);
    expect(svg).toHaveAttribute("height", "76");
    expect(svg).toHaveAttribute("viewBox", "0 0 180 38");
  });

  it("keeps one unit in a container narrower than a unit", () => {
    const svg = svgOf(<FestiveStripArt festival={festival} width={20} />);
    expect(svg.querySelectorAll("[data-strip-unit]")).toHaveLength(1);
  });

  it("fills the pattern from the id it was given", () => {
    const svg = svgOf(<FestivePatternArt festival={festival} id="kit-a" scale={0.8} className="absolute" />);
    expect(svg).toHaveClass("absolute");
    const pattern = svg.querySelector("pattern")!;
    expect(pattern).toHaveAttribute("id", "kit-a");
    expect(pattern).toHaveAttribute("width", "184");
    expect(svg.querySelector(":scope > rect")).toHaveAttribute("fill", "url(#kit-a)");
  });

  it("does not share ids between two patterns", () => {
    const { container } = render(
      <>
        <FestivePatternArt festival={festival} id="one" />
        <FestivePatternArt festival={festival} id="two" />
      </>,
    );
    const ids = [...container.querySelectorAll("[id]")].map((node) => node.id);
    expect(ids).toEqual(["one", "two"]);
  });

  it("renders the same markup every time on the server", () => {
    expect(renderToStaticMarkup(everything(festival))).toBe(renderToStaticMarkup(everything(festival)));
  });
});

describe("festive artwork motion hooks", () => {
  it.each(FESTIVALS.filter((f) => f !== "national-day"))("marks the swaying strip pieces of %s", (festival) => {
    const svg = svgOf(<FestiveStripArt festival={festival} width={360} />);
    const moving = svg.querySelectorAll('[data-festive="sway"]');
    expect(moving.length).toBeGreaterThan(0);
    for (const node of moving) expect(node).not.toHaveAttribute("transform");
  });

  it("marks the National Day pinwheel to spin", () => {
    const svg = svgOf(<FestiveMotifArt festival="national-day" />);
    expect(svg.querySelector('[data-festive="spin"]')).not.toBeNull();
  });
});
