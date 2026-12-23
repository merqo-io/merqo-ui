"use client";

import * as React from "react";
import { FestivePatternArt } from "./festive/pattern-art";
import { FestiveStrip } from "./festive-strip";
import { cn } from "./lib/utils";
import { useFestival, useFestiveLook } from "./use-festival";

export interface FestiveLoginDecorationProps {
  /** The server's current instant, to include the decoration in server HTML. */
  now?: string;
}

/** The strip and full page pattern behind a sign-in card, for `AuthShell`'s `decoration`. */
export function FestiveLoginDecoration({ now }: FestiveLoginDecorationProps): React.ReactElement | null {
  const festival = useFestival(now);
  const tone = useFestiveLook() === "subtle";
  const id = `festive-${React.useId().replace(/[^\w-]/g, "")}`;
  if (!festival) return null;
  return (
    <div aria-hidden="true" data-festive="login" className="pointer-events-none absolute inset-0 overflow-hidden print:hidden">
      <div
        data-festive="backdrop"
        className={cn("absolute inset-0 [mask-image:linear-gradient(transparent_66px,black_96px)]", !tone && "opacity-80")}
      >
        <FestivePatternArt festival={festival} id={id} className="block" tone={tone} />
      </div>
      <FestiveStrip now={now} className="mb-0 sm:mb-0" />
    </div>
  );
}
