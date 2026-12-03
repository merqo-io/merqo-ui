import * as React from "react";

import { cn } from "./lib/utils";

export interface StickyActionBarProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Pinned to the bottom of the viewport on phones so the primary action stays
 * under the thumb however long the step is; a plain row on lg+.
 */
export function StickyActionBar({
  children,
  className,
}: StickyActionBarProps): React.ReactElement {
  return (
    <div
      className={cn(
        "sticky bottom-0 z-20 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-background/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-sm backdrop-blur",
        "lg:static lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none",
        className,
      )}
    >
      {children}
    </div>
  );
}
