"use client";

import * as React from "react";
import type { Festival } from "./festive-calendar";
import { FestivePatternArt } from "./festive/pattern-art";
import { cn } from "./lib/utils";
import { useFestival, useFestiveLook } from "./use-festival";

// The inner box runs on into `main`'s bottom padding. The first 1.75rem of the
// mask is clear, so a box with no leftover room shows nothing.
const FILL =
  "absolute -inset-x-5 top-0 -bottom-7 overflow-hidden [mask-image:linear-gradient(transparent_1.75rem,black_4rem)]";

function Fill({ festival, className }: { festival: Festival; className?: string }) {
  const tone = useFestiveLook() === "subtle";
  const box = React.useRef<HTMLDivElement>(null);
  const id = `festive-${React.useId().replace(/[^\w-]/g, "")}`;
  const [bleed, setBleed] = React.useState<{ left: number; right: number }>();

  // Measured, not `100vw`: that includes the scrollbar and would scroll the page sideways.
  React.useLayoutEffect(() => {
    const node = box.current!;
    const measure = () => {
      const view = document.documentElement.clientWidth;
      if (view === 0) return;
      const rect = node.getBoundingClientRect();
      const next = { left: -rect.left, right: rect.right - view };
      setBleed((old) => (old?.left === next.left && old.right === next.right ? old : next));
    };
    measure();
    window.addEventListener("resize", measure);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(node);
    return () => {
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, []);

  return (
    <div
      ref={box}
      aria-hidden="true"
      data-festive="backdrop"
      className={cn("pointer-events-none relative min-h-0 w-full flex-1 print:hidden", className)}
    >
      <div className={cn(FILL, !tone && "opacity-[.62]")} style={bleed}>
        <FestivePatternArt festival={festival} id={id} className="block" tone={tone} />
      </div>
    </div>
  );
}

export interface FestiveBackdropProps {
  /** The server's current instant, to include the pattern in server HTML. */
  now?: string;
  className?: string;
}

/**
 * The background pattern for the empty space under a dashboard's content. Put
 * it last inside a `main` that is a flex column.
 */
export function FestiveBackdrop({ now, className }: FestiveBackdropProps): React.ReactElement | null {
  const festival = useFestival(now);
  return festival ? <Fill festival={festival} className={className} /> : null;
}
