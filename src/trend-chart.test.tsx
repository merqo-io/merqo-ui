import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TrendChart } from "./trend-chart";
import type { TrendChartPoint, TrendChartProps } from "./trend-chart";

const money = (n: number) => `S$${n.toFixed(2)}`;

function points(values: number[], estimated: number[] = []): TrendChartPoint[] {
  return values.map((value, i) => ({
    date: `2026-11-${String(i + 1).padStart(2, "0")}`,
    value,
    estimated: estimated.includes(i),
  }));
}

const base = {
  label: "Stock value",
  summary: "Stock value rose from S$10.00 to S$40.00.",
  formatValue: money,
};

function renderChart(props: Partial<TrendChartProps> = {}) {
  return render(<TrendChart {...base} points={points([10, 20, 30, 40])} {...props} />);
}

const slider = () => screen.getByRole("slider", { name: "Stock value readout" });
const readout = () => screen.getByTestId("trend-chart-readout");
const path = (kind: "solid" | "dashed") =>
  document.querySelector(`path[data-stroke="${kind}"]`)?.getAttribute("d") ?? null;

// Pins the plot to 100px wide so a clientX reads as a percentage.
function sizePlot() {
  slider().getBoundingClientRect = () => new DOMRect(0, 0, 100, 50);
}

describe("TrendChart", () => {
  it("names the image with the summary and keeps the readout outside it", () => {
    renderChart();
    const image = screen.getByRole("img", { name: base.summary });
    expect(image.contains(slider())).toBe(false);
  });

  it("lists every point in a visually hidden table", () => {
    renderChart({ points: points([10, 20], [0]) });
    const table = screen.getByRole("table", { name: "Stock value" });
    expect(table.closest(".sr-only")).not.toBeNull();
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.map((row) => row.textContent)).toEqual([
      "1 Nov 2026S$10.00Yes",
      "2 Nov 2026S$20.00No",
    ]);
  });

  it("starts the readout on the latest point", () => {
    renderChart();
    expect(readout()).toHaveTextContent("4 Nov 2026: S$40.00");
    expect(slider()).toHaveAttribute("aria-valuenow", "3");
    expect(slider()).toHaveAttribute("aria-valuemax", "3");
    expect(slider()).toHaveAttribute("aria-valuetext", "4 Nov 2026: S$40.00");
  });

  it("moves the readout with arrow keys, Home and End, stopping at the ends", async () => {
    const user = userEvent.setup();
    renderChart();
    await user.tab();
    expect(slider()).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(readout()).toHaveTextContent("4 Nov 2026");
    await user.keyboard("{ArrowLeft}");
    expect(readout()).toHaveTextContent("3 Nov 2026: S$30.00");
    await user.keyboard("{Home}");
    expect(readout()).toHaveTextContent("1 Nov 2026: S$10.00");
    await user.keyboard("{ArrowDown}");
    expect(readout()).toHaveTextContent("1 Nov 2026");
    await user.keyboard("{ArrowUp}");
    expect(readout()).toHaveTextContent("2 Nov 2026");
    await user.keyboard("{End}");
    expect(slider()).toHaveAttribute("aria-valuetext", "4 Nov 2026: S$40.00");
  });

  it("follows a mouse pointer", () => {
    renderChart();
    sizePlot();
    fireEvent.pointerMove(slider(), { clientX: 0 });
    expect(readout()).toHaveTextContent("1 Nov 2026");
    fireEvent.pointerMove(slider(), { clientX: 66 });
    expect(readout()).toHaveTextContent("3 Nov 2026");
    fireEvent.pointerMove(slider(), { clientX: 500 });
    expect(readout()).toHaveTextContent("4 Nov 2026");
  });

  it("reads the day whose step was touched", async () => {
    const user = userEvent.setup();
    renderChart({ variant: "step" });
    sizePlot();
    await user.pointer({ keys: "[TouchA]", target: slider(), coords: { clientX: 30 } });
    expect(readout()).toHaveTextContent("2 Nov 2026: S$20.00");
  });

  it("keeps the chosen day when the points are replaced, else shows the latest", () => {
    const { rerender } = renderChart();
    fireEvent.keyDown(slider(), { key: "Home" });
    rerender(<TrendChart {...base} points={points([10, 20])} />);
    expect(readout()).toHaveTextContent("1 Nov 2026");
    rerender(<TrendChart {...base} points={[{ date: "2026-12-01", value: 5 }]} />);
    expect(readout()).toHaveTextContent("1 Dec 2026: S$5.00");
  });

  it("starts the y axis at zero", () => {
    renderChart({ points: points([50, 100]) });
    expect(screen.getByTestId("trend-chart-axis")).toHaveTextContent("S$100.00S$0.00");
    expect(path("solid")).toBe("M0 50L1000 0");
  });

  it("holds each value across its own day in the step variant", () => {
    renderChart({ variant: "step", points: points([50, 100]) });
    expect(path("solid")).toBe("M0 50H500V0H1000");
    expect(path("dashed")).toBeNull();
  });

  it.each([
    ["start", [0], "M333.33 50L666.67 25L1000 0", "M0 75L333.33 50"],
    ["middle", [1], "M666.67 25L1000 0", "M0 75L333.33 50L666.67 25"],
    ["end", [3], "M0 75L333.33 50L666.67 25", "M666.67 25L1000 0"],
  ])("dashes an estimated run at the %s of a line", (_, estimated, solid, dashed) => {
    renderChart({ points: points([10, 20, 30, 40], estimated) });
    expect(path("solid")).toBe(solid);
    expect(path("dashed")).toBe(dashed);
  });

  it.each([
    ["start", [0], "M250 75V50H500V25H750V0H1000", "M0 75H250"],
    ["middle", [1], "M0 75H250M500 50V25H750V0H1000", "M250 75V50H500"],
    ["end", [2, 3], "M0 75H250V50H500", "M500 50V25H750V0H1000"],
  ])("dashes an estimated run at the %s of a step chart", (_, estimated, solid, dashed) => {
    renderChart({ variant: "step", points: points([10, 20, 30, 40], estimated) });
    expect(path("solid")).toBe(solid);
    expect(path("dashed")).toBe(dashed);
  });

  it("says in words what a dashed line means, only when something is estimated", () => {
    const { unmount } = renderChart();
    expect(screen.queryByText("Dashed line: estimated")).not.toBeInTheDocument();
    unmount();
    renderChart({ points: points([10, 20], [1]) });
    expect(screen.getByText("Dashed line: estimated")).toBeInTheDocument();
    expect(readout()).toHaveTextContent("2 Nov 2026: S$20.00 (estimated)");
    expect(slider()).toHaveAttribute("aria-valuetext", "2 Nov 2026: S$20.00 (estimated)");
  });

  it("renders a message and no chart without points", () => {
    renderChart({ points: [] });
    expect(screen.getByText("Stock value")).toBeInTheDocument();
    expect(screen.getByText("Nothing to chart yet.")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it.each([
    ["line", null],
    ["step", "M0 0H1000"],
  ] as const)("draws a single point as a %s chart", (variant, drawn) => {
    renderChart({ variant, points: points([10]) });
    expect(slider()).toHaveAttribute("aria-valuemax", "0");
    fireEvent.keyDown(slider(), { key: "ArrowLeft" });
    expect(readout()).toHaveTextContent("1 Nov 2026: S$10.00");
    expect(path("solid")).toBe(drawn);
    const marker = screen.getByTestId("trend-chart-marker");
    expect(marker.style.left).toContain("0.5");
    expect(marker.style.top).toBe("0%");
  });

  it("lays all zeros on the baseline with one axis label", () => {
    renderChart({ points: points([0, 0, 0]) });
    expect(path("solid")).toBe("M0 100L500 100L1000 100");
    expect(screen.getByTestId("trend-chart-axis").textContent).toBe("S$0.00");
  });

  it("draws equal values as a flat line at the top", () => {
    renderChart({ points: points([7, 7, 7]) });
    expect(path("solid")).toBe("M0 0L500 0L1000 0");
  });

  it("handles 400 points", () => {
    const many = Array.from({ length: 400 }, (_, i) => ({
      date: new Date(Date.UTC(2025, 0, 1 + i)).toISOString().slice(0, 10),
      value: i,
    }));
    renderChart({ points: many });
    expect(slider()).toHaveAttribute("aria-valuemax", "399");
    expect(screen.getAllByRole("row")).toHaveLength(401);
  });

  it("has no animation or transition", () => {
    const { container } = renderChart();
    expect(container.innerHTML).not.toMatch(/animate-|transition/);
  });
});
