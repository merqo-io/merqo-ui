import * as React from "react";

import { cn } from "./lib/utils";

export interface StepperProps {
  /** Step labels in order; the number prefix is added here. */
  steps: ReadonlyArray<string | { label: string }>;
  /** Zero-based index of the active step. */
  current: number;
  /** Names the list for assistive tech, e.g. "Setup progress". */
  "aria-label"?: string;
  className?: string;
}

/**
 * Horizontal numbered progress list for short wizards. The active step carries
 * `aria-current="step"`; earlier steps read as done through colour alone, so
 * the numbers and labels stay the same text throughout.
 */
export function Stepper({
  steps,
  current,
  "aria-label": ariaLabel,
  className,
}: StepperProps): React.ReactElement {
  return (
    <ol
      aria-label={ariaLabel}
      className={cn(
        "flex items-center gap-2 text-xs font-medium text-muted-foreground",
        className,
      )}
    >
      {steps.map((item, i) => {
        const label = typeof item === "string" ? item : item.label;
        return (
          <li key={`${i}-${label}`} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true">→</span>}
            <span
              aria-current={i === current ? "step" : undefined}
              className={cn(
                "rounded-full px-2.5 py-1",
                i === current && "bg-primary/10 text-primary",
                i < current && "text-foreground",
              )}
            >
              {i + 1}. {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
