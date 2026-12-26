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

// The panes paint above the content, so each is only as wide as its own margin;
// the masks soften the edges and are not what keeps the pattern off the content.
const SIDES = [
  {
    side: "left",
    fade: "[mask-image:linear-gradient(to_right,black_calc(100%_-_64px),transparent_calc(100%_-_12px))]",
  },
  {
    side: "right",
    fade: "[mask-image:linear-gradient(to_left,black_calc(100%_-_64px),transparent_calc(100%_-_12px))]",
  },
] as const;

// Clears the garland at the top, and fades out where FILL fades in. A box with
// no height puts that fade below `main`, so the panes reach its bottom edge.
const DOWN =
  "size-full [mask-image:linear-gradient(transparent_16px,black_72px,black_calc(var(--festive-drop)_+_1.75rem),transparent_calc(var(--festive-drop)_+_4rem))]";

const MIN_MARGIN = 60;

interface Room {
  /** Page width without the scrollbar. */
  view: number;
  /** From the box to each edge of the page. */
  left: number;
  right: number;
  /** From the top of the parent down to the box. */
  drop: number;
}

function Fill({ festival, className }: { festival: Festival; className?: string }) {
  const tone = useFestiveLook() === "subtle";
  const box = React.useRef<HTMLDivElement>(null);
  const id = `festive-${React.useId().replace(/[^\w-]/g, "")}`;
  const [room, setRoom] = React.useState<Room>();

  // Measured, not `100vw`: that includes the scrollbar and would scroll the page sideways.
  React.useLayoutEffect(() => {
    const node = box.current!;
    const parent = node.parentElement!;
    const measure = () => {
      const view = document.documentElement.clientWidth;
      if (view === 0) return;
      const rect = node.getBoundingClientRect();
      const next: Room = {
        view,
        left: rect.left,
        right: view - rect.right,
        drop: rect.top - parent.getBoundingClientRect().top,
      };
      setRoom((old) =>
        old && old.view === view && old.left === next.left && old.right === next.right && old.drop === next.drop
          ? old
          : next,
      );
    };
    measure();
    window.addEventListener("resize", measure);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    // A box that is already 0 high never resizes as the content grows; its parent does.
    observer?.observe(node);
    observer?.observe(parent);
    return () => {
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, []);

  const panes = room ? SIDES.filter(({ side }) => room[side] >= MIN_MARGIN) : [];
  // With no side panes the tiles start at the page's left edge, the crop narrow screens are drawn for.
  const centre = panes.length ? room!.view / 2 : undefined;

  return (
    <div
      ref={box}
      aria-hidden="true"
      data-festive="backdrop"
      className={cn("pointer-events-none relative min-h-0 w-full flex-1 print:hidden", className)}
    >
      <div className={cn(FILL, !tone && "opacity-[.62]")} style={room && { left: -room.left, right: -room.right }}>
        <FestivePatternArt
          festival={festival}
          id={id}
          className="block"
          tone={tone}
          origin={centre === undefined ? undefined : { centre, top: 0 }}
        />
      </div>
      {panes.map(({ side, fade }) => {
        const { drop, view } = room!;
        const width = room![side];
        const start = side === "left" ? 0 : view - width;
        return (
          <div
            key={side}
            data-festive-side={side}
            className={cn("absolute -bottom-7 overflow-hidden", fade, !tone && "opacity-[.62]")}
            style={{ [side]: -width, width, top: -drop }}
          >
            <div className={DOWN} style={{ "--festive-drop": `${drop}px` } as React.CSSProperties}>
              <FestivePatternArt
                festival={festival}
                id={`${id}-${side}`}
                className="block"
                tone={tone}
                origin={{ centre: centre! - start, top: drop }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export interface FestiveBackdropProps {
  /** The server's current instant, to include the pattern in server HTML. */
  now?: string;
  className?: string;
}

/**
 * The background pattern for the empty space around a dashboard's content: below
 * it, and down the side margins when they are wide. Put it last inside a `main`
 * that is a flex column.
 */
export function FestiveBackdrop({ now, className }: FestiveBackdropProps): React.ReactElement | null {
  const festival = useFestival(now);
  return festival ? <Fill festival={festival} className={className} /> : null;
}
