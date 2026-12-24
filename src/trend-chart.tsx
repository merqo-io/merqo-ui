"use client";

import * as React from "react";

import { cn } from "./lib/utils";
import { formatDate } from "./time";

export interface TrendChartPoint {
  /** Calendar day as `YYYY-MM-DD`. */
  date: string;
  /** Zero or more. */
  value: number;
  /** Draws the stretch dashed and says so in the readout and table. */
  estimated?: boolean;
}

export interface TrendChartProps {
  /** Oldest first, drawn evenly spaced: pass one point per period. */
  points: TrendChartPoint[];
  formatValue: (value: number) => string;
  /** `step` holds each value across its day; `line` joins the values. */
  variant?: "step" | "line";
  /** Visible title, also naming the readout and the table. */
  label: string;
  /** One sentence; the accessible name of the drawing, not drawn itself. */
  summary: string;
  className?: string;
}

const WIDTH = 1000;
const HEIGHT = 100;

const round = (n: number) => Math.round(n * 100) / 100;

// One subpath per unbroken run: restarting it at every segment would restart
// the dash pattern too, and short segments would then look solid.
function toPaths(
  points: TrendChartPoint[],
  max: number,
  variant: "step" | "line",
) {
  const paths = { solid: "", dashed: "" };
  let open: keyof typeof paths | null = null;
  const draw = (estimated: boolean, x: number, y: number) => {
    const kind = estimated ? "dashed" : "solid";
    if (open !== kind) paths[kind] += `M${round(x)} ${round(y)}`;
    open = kind;
    return kind;
  };
  const toY = (value: number) => HEIGHT - (value / max) * HEIGHT;

  points.forEach((point, i) => {
    const previous = points[i - 1];
    const y = toY(point.value);
    const estimated = Boolean(point.estimated);
    if (variant === "step") {
      const from = (i / points.length) * WIDTH;
      const to = ((i + 1) / points.length) * WIDTH;
      if (previous && previous.value !== point.value) {
        const kind = draw(estimated, from, toY(previous.value));
        paths[kind] += `V${round(y)}`;
      }
      const kind = draw(estimated, from, y);
      paths[kind] += `H${round(to)}`;
    } else if (previous) {
      const step = WIDTH / (points.length - 1);
      const kind = draw(
        estimated || Boolean(previous.estimated),
        (i - 1) * step,
        toY(previous.value),
      );
      paths[kind] += `L${round(i * step)} ${round(y)}`;
    }
  });
  return paths;
}

const readoutText = (
  point: TrendChartPoint,
  formatValue: TrendChartProps["formatValue"],
) =>
  `${formatDate(point.date)}: ${formatValue(point.value)}${point.estimated ? " (estimated)" : ""}`;

/**
 * Dependency-free line or step chart of a value per day, on a zero baseline,
 * with a pointer, touch and keyboard readout and a visually hidden data table.
 */
export function TrendChart({
  points,
  formatValue,
  variant = "line",
  label,
  summary,
  className,
}: TrendChartProps) {
  // Held as a date so the choice survives a new array of the same days.
  const [picked, setPicked] = React.useState<string | null>(null);

  const max = points.reduce((top, point) => Math.max(top, point.value), 0);
  // All zeros still needs a divisor; the line then lies on the baseline.
  const scale = max || 1;
  const paths = React.useMemo(
    () => toPaths(points, scale, variant),
    [points, scale, variant],
  );
  // Memoised so moving the readout does not rebuild hundreds of rows.
  const table = React.useMemo(
    () => (
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Value</th>
              <th scope="col">Estimated</th>
            </tr>
          </thead>
          <tbody>
            {points.map((point) => (
              <tr key={point.date}>
                <th scope="row">{formatDate(point.date)}</th>
                <td>{formatValue(point.value)}</td>
                <td>{point.estimated ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ),
    [points, formatValue, label],
  );

  const count = points.length;
  const found = points.findIndex((point) => point.date === picked);
  const index = found === -1 ? count - 1 : found;
  const current = points[index];

  const heading = <figcaption className="text-sm font-medium">{label}</figcaption>;

  if (!current) {
    return (
      <figure className={cn("min-w-0 space-y-2", className)}>
        {heading}
        <p className="text-sm text-muted-foreground">Nothing to chart yet.</p>
      </figure>
    );
  }

  const pick = (next: number) => {
    const point = points[Math.min(Math.max(next, 0), count - 1)];
    if (point) setPicked(point.date);
  };

  const pickAt = (event: React.PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (!box.width) return;
    const share = (event.clientX - box.left) / box.width;
    pick(
      variant === "step"
        ? Math.floor(share * count)
        : Math.round(share * (count - 1)),
    );
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const next = {
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      Home: 0,
      End: count - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    pick(next);
  };

  let across = 0.5;
  if (variant === "step") across = (index + 0.5) / count;
  else if (count > 1) across = index / (count - 1);
  // The plot is inset by 0.375rem a side so the marker never overhangs the box.
  const left = `calc(0.375rem + (100% - 0.75rem) * ${across})`;
  const text = readoutText(current, formatValue);
  const first = points[0];
  const last = points[count - 1];

  return (
    <figure className={cn("relative min-w-0 space-y-2", className)}>
      {heading}
      <div className="flex gap-2 pt-1">
        <div
          data-testid="trend-chart-axis"
          className={cn(
            "flex h-40 shrink-0 flex-col items-end font-mono text-xs text-muted-foreground",
            max > 0 ? "justify-between" : "justify-end",
          )}
        >
          {max > 0 ? <span className="-translate-y-1/2">{formatValue(max)}</span> : null}
          <span className="translate-y-1/2">{formatValue(0)}</span>
        </div>
        <div className="relative h-40 min-w-0 flex-1 border-b border-border">
          <div aria-hidden="true" className="absolute inset-x-0 top-0 border-t border-border" />
          <svg
            role="img"
            aria-label={summary}
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            preserveAspectRatio="none"
            className="absolute inset-y-0 left-1.5 h-full w-[calc(100%-0.75rem)] overflow-visible text-primary"
          >
            {(["solid", "dashed"] as const).map((kind) =>
              paths[kind] ? (
                <path
                  key={kind}
                  data-stroke={kind}
                  d={paths[kind]}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeDasharray={kind === "dashed" ? "4 3" : undefined}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              ) : null,
            )}
          </svg>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 border-l border-muted-foreground/50"
            style={{ left }}
          />
          <div
            aria-hidden="true"
            data-testid="trend-chart-marker"
            className={cn(
              "pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary",
              current.estimated ? "bg-background" : "bg-primary",
            )}
            style={{ left, top: `${round(100 - (current.value / scale) * 100)}%` }}
          />
          {/* A sibling of the image: role="img" would hide a control inside it. */}
          <div
            role="slider"
            tabIndex={0}
            aria-label={`${label} readout`}
            aria-valuemin={0}
            aria-valuemax={count - 1}
            aria-valuenow={index}
            aria-valuetext={text}
            onKeyDown={onKeyDown}
            onPointerDown={pickAt}
            onPointerMove={pickAt}
            className="absolute inset-x-1.5 inset-y-0 cursor-crosshair touch-pan-y rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          />
        </div>
      </div>
      {first && last && count > 1 ? (
        <div className="flex justify-between gap-2 text-xs text-muted-foreground">
          <span>{formatDate(first.date)}</span>
          <span>{formatDate(last.date)}</span>
        </div>
      ) : null}
      <p data-testid="trend-chart-readout" className="font-mono text-sm wrap-anywhere">
        {text}
      </p>
      {points.some((point) => point.estimated) ? (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <span aria-hidden="true" className="w-6 shrink-0 border-t-2 border-dashed border-primary" />
          Dashed line: estimated
        </p>
      ) : null}
      {table}
    </figure>
  );
}
