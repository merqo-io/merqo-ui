import * as React from "react";

import { cn } from "./lib/utils";

export interface SkeletonRevealProps {
  /** While true the skeleton shows; when it turns false the content takes its place. */
  loading: boolean;
  /** Usually a `DataTableSkeleton`, `StatTileSkeleton` or `ListSkeleton`. */
  skeleton: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Swaps a skeleton for loaded content with a short fade instead of a pop. The
 * fade is the content wrapper entering from transparent, so there is no state
 * and no client code; reduced motion shortens it to 1ms.
 */
export function SkeletonReveal({ loading, skeleton, children, className }: SkeletonRevealProps) {
  if (loading) return <>{skeleton}</>;
  return (
    <div
      data-slot="skeleton-reveal"
      className={cn(
        "transition-opacity duration-200 ease-out starting:opacity-0 motion-reduce:duration-1",
        className,
      )}
    >
      {children}
    </div>
  );
}
