"use client";

import * as React from "react";
import type { Festival } from "./festive-calendar";
import { FestiveStripArt } from "./festive/strip-art";
import { cn } from "./lib/utils";
import { readStored, writeStored } from "./stored-value";
import { sgDayKey } from "./time";
import { useFestival } from "./use-festival";

const ENTRANCE_KEY = "merqo:festive-entrance";
const NARROW_SCALE = 0.82;
// Tailwind's `sm`, so the drawn height matches the height the classes reserve.
const WIDE_QUERY = "(min-width: 40rem)";
const SWING = [9, -6, 3, -1.2, 0];
const SWING_OFFSETS = [0, 0.3, 0.58, 0.8, 1];

// Covers blocked storage, where the day cannot be remembered across pages.
let playedOn: string | null = null;

function claimEntrance(): boolean {
  const today = sgDayKey(Date.now());
  if (playedOn === today || readStored(ENTRANCE_KEY) === today) return false;
  playedOn = today;
  writeStored(ENTRANCE_KEY, today);
  return true;
}

// Only the whole garland and the groups marked as hanging move; a full pattern
// of nodes is far too many to animate, and the flag may not move on its own.
function playEntrance(box: HTMLElement): void {
  const garland = box.firstElementChild;
  if (!garland || typeof garland.animate !== "function") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !claimEntrance()) return;
  garland.animate([{ transform: "translateY(-100%)" }, { transform: "none" }], {
    duration: 900,
    easing: "cubic-bezier(.16,1,.3,1)",
    fill: "backwards",
  });
  const swing = SWING.map((degrees, i) => ({ transform: `rotate(${degrees}deg)`, offset: SWING_OFFSETS[i] }));
  for (const item of box.querySelectorAll('[data-festive="sway"]')) {
    item.animate(swing, { duration: 2200, delay: 250, easing: "cubic-bezier(.3,.7,.3,1)", fill: "backwards" });
  }
}

function Garland({ festival, className }: { festival: Festival; className?: string }) {
  const box = React.useRef<HTMLDivElement>(null);
  const [{ width, scale }, setSize] = React.useState({ width: 0, scale: 1 });

  React.useLayoutEffect(() => {
    const node = box.current!;
    const measure = () => {
      const next = { width: node.clientWidth, scale: window.matchMedia(WIDE_QUERY).matches ? 1 : NARROW_SCALE };
      setSize((size) => (size.width === next.width && size.scale === next.scale ? size : next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const drawn = width > 0;
  React.useLayoutEffect(() => {
    if (drawn) playEntrance(box.current!);
  }, [drawn]);

  return (
    <div
      ref={box}
      aria-hidden="true"
      data-festive="strip"
      className={cn(
        "pointer-events-none -mb-[23px] h-[31px] shrink-0 overflow-hidden leading-none sm:-mb-6 sm:h-[38px] print:hidden",
        className,
      )}
    >
      {drawn ? <FestiveStripArt festival={festival} width={width} scale={scale} /> : null}
    </div>
  );
}

export interface FestiveStripProps {
  /** The server's current instant, to reserve the strip in server HTML. */
  now?: string;
  className?: string;
}

/** The hanging garland across the top of a page, only while a festival run is on. */
export function FestiveStrip({ now, className }: FestiveStripProps): React.ReactElement | null {
  const festival = useFestival(now);
  return festival ? <Garland key={festival} festival={festival} className={className} /> : null;
}
