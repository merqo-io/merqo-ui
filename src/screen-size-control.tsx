"use client";

import type { ReactElement } from "react";

import { useScreenScale } from "./use-screen-scale";
import { Button } from "./ui/button";
import { cn } from "./lib/utils";

const STEP_BUTTON = "min-h-11 min-w-11 rounded-full px-3";

export interface ScreenSizeControlProps {
  /** localStorage key the choice is remembered under, e.g. "qkit:scale:board". */
  storageKey: string;
  className?: string;
}

export function ScreenSizeControl({ storageKey, className }: ScreenSizeControlProps): ReactElement {
  const { percent, canDecrease, canIncrease, decrease, increase, reset } =
    useScreenScale(storageKey);
  return (
    <div role="group" aria-label="Text size" className={cn("flex items-center gap-1", className)}>
      <Button
        variant="outline"
        className={STEP_BUTTON}
        onClick={decrease}
        disabled={!canDecrease}
        aria-label="Smaller text"
      >
        A-
      </Button>
      <Button
        variant="outline"
        className={cn(STEP_BUTTON, "tabular-nums")}
        onClick={reset}
        disabled={percent === 100}
        aria-label="Reset text size"
      >
        {percent}%
      </Button>
      <Button
        variant="outline"
        className={STEP_BUTTON}
        onClick={increase}
        disabled={!canIncrease}
        aria-label="Larger text"
      >
        A+
      </Button>
    </div>
  );
}
