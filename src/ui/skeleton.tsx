import * as React from "react";

import { cn } from "../lib/utils";

/**
 * For the wrapper around a group of skeleton blocks, not a block itself: a
 * block already runs the pulse animation. Holds the wrapper invisible for
 * `delayMs`, then fades it in. Pure CSS, so it works in a Server Component and
 * a load that finishes first never shows the skeleton. The space is reserved
 * the whole time, so nothing shifts. Reduced motion keeps the delay and drops
 * the fade to 1ms.
 */
function skeletonDelay(delayMs: number | undefined) {
  if (!delayMs || delayMs <= 0) return { className: undefined, style: undefined };
  return {
    className:
      "animate-in fade-in fill-mode-backwards duration-150 ease-out motion-reduce:duration-1",
    style: { animationDelay: `${delayMs}ms` } as React.CSSProperties,
  };
}

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "bg-accent animate-pulse rounded-md motion-reduce:animate-none",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton, skeletonDelay };
