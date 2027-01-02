import * as React from "react";
import { Lock } from "lucide-react";

import { DefaultAppLink, type AppLinkComponent } from "./app-link";
import { cn } from "./lib/utils";
import { FOCUS_RING } from "./recipes";

export interface ProMarkProps {
  /** Tier name shown next to the lock. */
  label?: string;
  className?: string;
}

/**
 * Non-interactive lock badge for Pro-only options. Use `ProLock` instead when
 * the spot itself should be a link to the plan page.
 */
export function ProMark({
  label = "Pro",
  className,
}: ProMarkProps): React.ReactElement {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground",
        className,
      )}
    >
      <Lock aria-hidden="true" className="size-3" />
      {label}
    </span>
  );
}

export interface ProTeaserLineProps {
  /** What Pro adds at this spot. */
  children: React.ReactNode;
  /** The plan or upgrade page. */
  href: string;
  /** Link text. */
  linkLabel?: string;
  /** Text of the lock badge. */
  markLabel?: string;
  /** Pass `next/link`'s `Link` to keep client-side navigation. */
  LinkComponent?: AppLinkComponent;
  className?: string;
}

/** One read-only line: lock badge, what Pro adds, and a link to the plan page. */
export function ProTeaserLine({
  children,
  href,
  linkLabel = "Unlock with Pro",
  markLabel,
  LinkComponent = DefaultAppLink,
  className,
}: ProTeaserLineProps): React.ReactElement {
  return (
    <p
      className={cn(
        "flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground",
        className,
      )}
    >
      <ProMark label={markLabel} />
      <span>{children}</span>
      <LinkComponent href={href} className={`${FOCUS_RING} font-medium text-primary underline`}>
        {linkLabel}
      </LinkComponent>
    </p>
  );
}
