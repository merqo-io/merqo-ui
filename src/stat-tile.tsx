import * as React from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { ElevatedCard } from "./elevated-card";
import { CountUp } from "./count-up";
import { cn } from "./lib/utils";

export interface DeltaPillProps {
  pct: number | null;
  /** Native title tooltip, e.g. "vs the previous period". */
  tooltip?: string;
  /** "xs" matches loopkit's smaller pill; "sm" (default) matches qkit's. */
  size?: "xs" | "sm";
  /** Overrides the down-state background/text classes (the up state uses the kit's `success` token, so a kit must define `--success` and expose it as the `success` colour). */
  downClassName?: string;
}

const DEFAULT_DOWN = "bg-destructive/12 text-destructive";

export function DeltaPill({
  pct,
  tooltip,
  size = "sm",
  downClassName = DEFAULT_DOWN,
}: DeltaPillProps) {
  if (pct === null) return null;
  const up = pct >= 0;
  const Icon = up ? ArrowUp : ArrowDown;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full py-0.5 font-semibold tabular-nums",
        "text-xs",
        size === "xs" ? "px-1" : "px-1.5",
        up
          ? "bg-success/12 text-success"
          : downClassName,
      )}
      title={tooltip}
    >
      <Icon className="size-3" />
      {Math.abs(Math.round(pct))}%
    </span>
  );
}

export interface StatTileProps {
  className?: string;
  labelClassName?: string;
  label: string;
  value: string;
  /** Font treatment for the value — callers pick mono/display/plain instead of it being fixed. */
  valueClassName?: string;
  caption?: string;
  captionClassName?: string;
  /** Hover tooltip on the whole tile (native title), e.g. the cancelled count behind Fulfilled. */
  hint?: string;
  primary?: boolean;
  /** Renders value above label instead of the default label-above-value. */
  reverse?: boolean;
  /** Renders the standard 2-state up/down pill. Mutually exclusive with deltaSlot. */
  delta?: number | null;
  /** Renders arbitrary content in the label row instead of the standard pill (e.g. a breakdown-popover trigger, or an icon). Mutually exclusive with delta. */
  deltaSlot?: React.ReactNode;
  deltaTooltip?: string;
  deltaSize?: "xs" | "sm";
  deltaDownClassName?: string;
  /** Arbitrary content rendered beside the value itself (e.g. a 3-state trend indicator that doesn't fit DeltaPill's 2-state contract). */
  valueTrailing?: React.ReactNode;
  /** Renders the `ElevatedCard` chrome (border, background, shadow, padding) on the tile itself; `className` then styles the card. */
  card?: boolean;
  /** Counts the number from its previous value to the new one when `value` changes. Off by default; reduced motion shows the final value at once. */
  animateValue?: boolean;
}

/**
 * The label/value/delta content shared across every kit's stat strip. Has no
 * outer shell by default, since some kits wrap it in their own container; set
 * `card` for the family's `ElevatedCard` shell.
 */
export function StatTile({
  className,
  labelClassName,
  label,
  value,
  valueClassName,
  caption,
  captionClassName,
  hint,
  primary,
  reverse,
  delta,
  deltaSlot,
  deltaTooltip,
  deltaSize,
  deltaDownClassName,
  valueTrailing,
  card,
  animateValue,
}: StatTileProps) {
  const valueNode = animateValue ? <CountUp value={value} /> : value;
  const deltaContent =
    deltaSlot !== undefined
      ? deltaSlot
      : delta !== undefined && (
          <DeltaPill
            pct={delta}
            tooltip={deltaTooltip}
            size={deltaSize}
            downClassName={deltaDownClassName}
          />
        );

  const labelRow = (
    <div className="flex items-start justify-between gap-2">
      <p
        className={cn(
          "text-xs font-medium",
          primary ? "text-primary" : "text-muted-foreground",
          labelClassName,
        )}
      >
        {label}
      </p>
      {deltaContent}
    </div>
  );

  const valueRow = valueTrailing ? (
    <div className="flex items-baseline gap-2">
      <p
        className={cn(
          "min-w-0 break-words text-xl font-bold leading-none tabular-nums",
          valueClassName,
        )}
      >
        {valueNode}
      </p>
      {valueTrailing}
    </div>
  ) : (
    <p
      className={cn(
        "min-w-0 break-words text-xl font-bold leading-none tabular-nums",
        valueClassName,
      )}
    >
      {valueNode}
    </p>
  );

  const Root = card ? ElevatedCard : "div";
  return (
    <Root
      title={hint}
      className={cn(
        "flex flex-col gap-2",
        card && "p-4",
        hint && "cursor-help",
        className,
      )}
    >
      {reverse ? (
        <>
          <div className="flex items-center justify-between gap-2">
            {valueRow}
            {deltaContent}
          </div>
          <p
            className={cn(
              "text-xs font-medium text-muted-foreground",
              labelClassName,
            )}
          >
            {label}
          </p>
        </>
      ) : (
        <>
          {labelRow}
          {valueRow}
        </>
      )}
      {caption && (
        <p
          className={cn(
            "mt-auto break-words text-xs text-muted-foreground tabular-nums",
            captionClassName,
          )}
        >
          {caption}
        </p>
      )}
    </Root>
  );
}
