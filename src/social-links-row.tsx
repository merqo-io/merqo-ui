import type * as React from "react";
import { cn } from "./lib/utils";
import { SOCIAL_LINK_FIELDS, type SocialLinks } from "./social-icons";
import { FOCUS_RING } from "./recipes";

export interface SocialLinksRowProps {
  links: SocialLinks;
  className?: string;
}

/**
 * Icon row of a vendor's social/website links for customer-facing pages.
 * Renders nothing when no link is set. No state or hooks, so it has no
 * "use client" and can render inside a Server Component. Each mark sits on a
 * `bg-background` chip so currentColor marks stay legible on any kit theme.
 */
export function SocialLinksRow({
  links,
  className,
}: SocialLinksRowProps): React.JSX.Element | null {
  const entries = SOCIAL_LINK_FIELDS.filter(({ key }) => links[key]);
  if (entries.length === 0) return null;

  return (
    <div className={cn("flex items-center gap-3", className)}>
      {entries.map(({ key, label, icon: Icon }) => (
        <a
          key={key}
          href={links[key]}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          className={`${FOCUS_RING} grid size-11 place-items-center rounded-full border border-border bg-background text-foreground shadow-sm transition-transform hover:scale-105`}
        >
          <Icon className="size-4" />
        </a>
      ))}
    </div>
  );
}
