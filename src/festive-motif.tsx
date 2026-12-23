"use client";

import type * as React from "react";
import { FestiveMotifArt } from "./festive/motif-art";
import { cn } from "./lib/utils";
import { useFestival } from "./use-festival";

const PLACEMENTS = {
  // `festive-beside` carries no style: `DashboardNav` looks for it to make room.
  beside: "festive-beside absolute -top-[3px] start-[calc(100%+3px)] size-[23px]",
  corner: "size-full",
};

export interface FestiveMotifProps {
  /** The server's current instant, to include the ornament in server HTML. */
  now?: string;
  /**
   * "beside" (default) hangs off a `relative` wordmark without moving it;
   * "corner" fills `AuthShell`'s `signature` box.
   */
  placement?: keyof typeof PLACEMENTS;
}

/** The small festival ornament, only while a festival run is on. */
export function FestiveMotif({ now, placement = "beside" }: FestiveMotifProps): React.ReactElement | null {
  const festival = useFestival(now);
  return festival ? (
    <FestiveMotifArt festival={festival} className={cn("pointer-events-none print:hidden", PLACEMENTS[placement])} />
  ) : null;
}
