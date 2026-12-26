import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Festival } from "../festive-calendar";
import { FestiveMotifArt } from "./motif-art";
import { FLAG_RED, WHITE } from "./palette";
import { FestivePatternArt } from "./pattern-art";
import { FestiveStripArt } from "./strip-art";

const UNITS: Record<Festival, number> = {
  "chinese-new-year": 138,
  "hari-raya-puasa": 128,
  "national-day": 160,
  deepavali: 122,
  christmas: 140,
};
const FESTIVALS = Object.keys(UNITS) as Festival[];

// National Day alternates orchid and flag pins, so its repeats come in pairs.
const unitsIn = (festival: Festival, width: number) => {
  const group = festival === "national-day" ? 2 : 1;
  return group * Math.max(1, Math.round(width / (UNITS[festival] * group)));
};

const svgOf = (element: React.ReactElement) => render(element).container.querySelector("svg")!;

const badAttributes = (svg: Element) =>
  [svg, ...svg.querySelectorAll("*")].flatMap((node) =>
    [...node.attributes].filter((a) => /NaN|Infinity|undefined/.test(a.value)).map((a) => `${node.tagName} ${a.name}`),
  );

const negativeSizes = (svg: Element) =>
  [svg, ...svg.querySelectorAll("*")].flatMap((node) =>
    ["width", "height", "r", "rx", "ry"]
      .filter((name) => Number.parseFloat(node.getAttribute(name) ?? "0") < 0)
      .map((name) => `${node.tagName} ${name}`),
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
    expect(units).toHaveLength(unitsIn(festival, width));
    expect(badAttributes(svg)).toEqual([]);
  });

  it("scales the strip without stretching it", () => {
    const svg = svgOf(<FestiveStripArt festival={festival} width={360} scale={2} />);
    expect(svg).toHaveAttribute("height", "76");
    expect(svg).toHaveAttribute("viewBox", "0 0 180 38");
  });

  it.each([0, 20])("stays well formed in a %ipx container", (width) => {
    const svg = svgOf(<FestiveStripArt festival={festival} width={width} />);
    expect(svg.querySelectorAll("[data-strip-unit]")).toHaveLength(unitsIn(festival, width));
    expect(badAttributes(svg)).toEqual([]);
    expect(negativeSizes(svg)).toEqual([]);
  });

  it.each([":r0:", "\u00abr0\u00bb"])("fills the pattern from a useId-shaped id %s", (id) => {
    const svg = svgOf(<FestivePatternArt festival={festival} id={id} />);
    expect(svg.querySelector("pattern")).toHaveAttribute("id", id);
    expect(svg.querySelector(":scope > rect")).toHaveAttribute("fill", `url(#${id})`);
  });

  it("fills the pattern from the id it was given", () => {
    const svg = svgOf(<FestivePatternArt festival={festival} id="kit-a" scale={0.8} className="absolute" />);
    expect(svg).toHaveClass("absolute");
    const pattern = svg.querySelector("pattern")!;
    expect(pattern).toHaveAttribute("id", "kit-a");
    expect(pattern).toHaveAttribute("width", festival === "national-day" ? "208" : "184");
    expect(svg.querySelector(":scope > rect")).toHaveAttribute("fill", "url(#kit-a)");
  });

  it("starts its tiles where it is told to, and at the corner otherwise", () => {
    const at = (element: ReactElement) => svgOf(element).querySelector("pattern")!;
    const plain = at(<FestivePatternArt festival={festival} id="p" />);
    expect(plain).not.toHaveAttribute("x");
    expect(plain).not.toHaveAttribute("y");
    const moved = at(<FestivePatternArt festival={festival} id="p" origin={{ centre: 500, top: 40 }} />);
    expect(moved).toHaveAttribute("x", String(500 - Number(moved.getAttribute("width")) / 2));
    expect(moved).toHaveAttribute("y", "40");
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

const numbers = (value: string) => (value.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

interface Span {
  left: number;
  right: number;
}

/** A flag's extent in strip units, its grey outline included. */
function flagBox(flag: Element) {
  const [x = Number.NaN, y = Number.NaN, scale = Number.NaN] = numbers(flag.getAttribute("transform")!);
  return { left: x - scale, right: x + 55 * scale, top: y - scale, bottom: y + 37 * scale };
}

const pennantSpan = (pennant: Element): Span => {
  const xs = numbers(pennant.getAttribute("d")!).filter((_, i) => i % 2 === 0);
  return { left: Math.min(...xs), right: Math.max(...xs) };
};

// An orchid petal reaches 13 units either side of the pin before its 1.05 scale.
const orchidSpan = (orchid: Element): Span => {
  const [x = Number.NaN] = numbers(orchid.closest("svg > g > g")!.getAttribute("transform")!);
  return { left: x - 13.7, right: x + 13.7 };
};

const overlaps = (a: Span, b: Span) => a.left < b.right && b.left < a.right;

const nationalStrip = (width: number, scale = 1) => svgOf(<FestiveStripArt festival="national-day" width={width} scale={scale} />);

describe("festive artwork: the Singapore flag", () => {
  it.each([
    [81, 1],
    [320, 1],
    [360, 1],
    [768, 2],
    [1280, 4],
  ])("is drawn whole and clear of the other pieces at %ipx", (width, count) => {
    const svg = nationalStrip(width);
    const flags = [...svg.querySelectorAll("[data-flag]")];
    const others = [
      ...[...svg.querySelectorAll("[data-pennant]")].map(pennantSpan),
      ...[...svg.querySelectorAll("[data-orchid]")].map(orchidSpan),
    ];
    expect(flags).toHaveLength(count);
    expect(others.length).toBeGreaterThan(0);
    for (const box of flags.map(flagBox)) {
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(width);
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.bottom).toBeLessThanOrEqual(38);
      expect(others.filter((other) => overlaps(box, other))).toEqual([]);
    }
  });

  it.each([81, 360, 768, 1280])("is painted over by nothing at %ipx", (width) => {
    const svg = nationalStrip(width);
    const units = [...svg.querySelectorAll("[data-strip-unit]")];
    const flags = [...svg.querySelectorAll("[data-flag]")];
    expect(units.length).toBeGreaterThan(0);
    expect(flags.length).toBeGreaterThan(0);
    for (const flag of flags) {
      for (const unit of units) {
        expect(unit.compareDocumentPosition(flag)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      }
      const later = [...svg.querySelectorAll("[data-orchid]")].filter(
        (orchid) => flag.compareDocumentPosition(orchid) & Node.DOCUMENT_POSITION_FOLLOWING,
      );
      expect(later.length).toBeGreaterThan(0);
      expect(later.map(orchidSpan).filter((orchid) => overlaps(flagBox(flag), orchid))).toEqual([]);
    }
  });

  it("alternates orchid and flag pins, starting and ending on an orchid", () => {
    const pins = [...nationalStrip(1280).querySelectorAll(":scope > g:not([data-strip-unit])")];
    expect(pins.map((pin) => (pin.querySelector("[data-flag]") ? "flag" : "orchid"))).toEqual(
      Array.from({ length: 9 }, (_, i) => (i % 2 ? "flag" : "orchid")),
    );
    expect(pins.filter((pin) => pin.querySelector("[data-orchid]"))).toHaveLength(5);
  });

  it.each([0, 20, 80])("is left out where it cannot fit, at %ipx", (width) => {
    const svg = nationalStrip(width);
    expect(svg.querySelector("[data-flag]")).toBeNull();
    expect(badAttributes(svg)).toEqual([]);
  });

  it("judges the fit in drawn units, not CSS pixels", () => {
    expect(nationalStrip(160, 2).querySelector("[data-flag]")).toBeNull();
    expect(nationalStrip(162, 2).querySelectorAll("[data-flag]")).toHaveLength(1);
  });

  it("keeps the 3:2 design with its crescent and five stars", () => {
    const flag = nationalStrip(360).querySelector("[data-flag]")!;
    const drawn = [...flag.children].map((node) => [
      node.tagName,
      node.getAttribute("d") ?? numbers(["cx", "cy", "r", "width", "height"].map((a) => node.getAttribute(a) ?? "").join(" ")),
      node.getAttribute("fill"),
    ]);
    const star = "m15.03 3.475-1.01393 3.120554 2.654502-1.928609h-3.281145l2.654502 1.928609z";
    expect(drawn).toEqual([
      ["rect", [56, 38], expect.any(String)],
      ["path", "M0 0h54v36H0z", WHITE],
      ["path", "M0 0h54v18H0z", FLAG_RED],
      ["circle", [11.405, 9, 6.625], WHITE],
      ["circle", [15.03, 9, 7.25], FLAG_RED],
      ...Array.from({ length: 5 }, () => ["path", star, WHITE]),
    ]);
    expect([...flag.querySelectorAll(":scope > path[transform]")].map((node) => node.getAttribute("transform"))).toEqual(
      [0, 72, 144, 216, 288].map((turn) => `rotate(${turn} 15.03 9)`),
    );
  });

  it("is upright and never animated", () => {
    const svg = nationalStrip(1280);
    for (const flag of svg.querySelectorAll("[data-flag]")) {
      expect(flag.getAttribute("transform")).toMatch(/^translate\([^)]*\) scale\([^ ,)]*\)$/);
      for (let node = flag.parentElement!; node !== svg.parentElement; node = node.parentElement!) {
        expect(node).not.toHaveAttribute("transform");
        expect(node).not.toHaveAttribute("data-festive");
        expect(node).not.toHaveAttribute("style");
      }
      expect(flag).not.toHaveAttribute("data-festive");
      expect(flag.querySelector("[data-festive]")).toBeNull();
    }
  });

  it("is not part of the backdrop or the motif", () => {
    const { container } = render(
      <>
        <FestivePatternArt festival="national-day" id="p" />
        <FestiveMotifArt festival="national-day" />
      </>,
    );
    expect(container.querySelector("[data-flag]")).toBeNull();
    expect(container.innerHTML).not.toContain(FLAG_RED);
  });

  it("leaves the backdrop both orchids and firework bursts", () => {
    const svg = svgOf(<FestivePatternArt festival="national-day" id="p" />);
    const spokes = Array.from({ length: 12 }, (_, i) => `rotate(${i * 30})`).join();
    const bursts = [...svg.querySelectorAll("g")].filter(
      (node) => [...node.children].map((child) => child.getAttribute("transform")).join() === spokes,
    );
    expect(svg.querySelectorAll("[data-orchid]").length).toBeGreaterThan(0);
    expect(bursts.length).toBeGreaterThan(0);
  });
});

describe("festive artwork motion hooks", () => {
  it.each(FESTIVALS)("marks the swaying strip pieces of %s", (festival) => {
    const svg = svgOf(<FestiveStripArt festival={festival} width={360} />);
    const moving = svg.querySelectorAll('[data-festive="sway"]');
    expect(moving.length).toBeGreaterThan(0);
    for (const node of moving) {
      expect(node).not.toHaveAttribute("transform");
      expect((node as SVGElement).style.transformBox).toBe("fill-box");
      expect((node as SVGElement).style.transformOrigin).toBe("50% 0");
    }
  });
});
