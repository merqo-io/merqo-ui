import * as React from "react";

import { cn } from "./lib/utils";

export type ChoiceTileProps = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "aria-pressed"
> & {
  /** Marks the tile as the current pick; exposed as `aria-pressed`. */
  selected?: boolean;
};

/**
 * Selectable card-style button for picking one option out of a small grid.
 * Children lay out as a left-aligned column, so pass a title span and an
 * optional description span.
 */
export function ChoiceTile({
  selected = false,
  type = "button",
  className,
  children,
  ...props
}: ChoiceTileProps): React.ReactElement {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        "flex flex-col items-start gap-0.5 rounded-xl border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        selected ? "border-primary bg-primary/10" : "bg-card hover:bg-muted/50",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
