"use client";

import * as React from "react";
import { ContextAppLink } from "./app-link-provider";
import { Menu } from "lucide-react";

import { AccountMenu, type AccountMenuProps } from "./account-menu";
import { cn } from "./lib/utils";

export type DashboardNavLinkProps =
  React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
  };

export type DashboardNavProps = {
  wordmark: React.ReactNode;
  navLinks: { href: string; label: string }[];
  isActiveHref?: (href: string) => boolean;
  tourAnchor?: (href: string) => string;
  /**
   * Component used to render each nav link — defaults to a plain `<a>` so
   * this package stays framework-agnostic. Next.js consumers should pass
   * `next/link`'s `Link` here: a plain `<a>` forces a full page reload on
   * every nav click, which can abort any in-flight client-side write
   * (e.g. an unawaited "mark seen" call) started just before the click.
   */
  LinkComponent?: React.ComponentType<DashboardNavLinkProps>;
  /**
   * Links render in the burger menu below this breakpoint and inline at or
   * above it. Defaults to `"sm"`; raise it when many links would overflow
   * the header between `sm` and the width they need.
   */
  collapseBelow?: "sm" | "md" | "lg" | "xl";
  /**
   * `"menu"` (default) shows the burger and its panel below the
   * `collapseBelow` breakpoint. `"none"` renders neither, for a kit that
   * navigates on phone some other way (e.g. a bottom tab bar). Inline links
   * at or above the breakpoint are unaffected.
   */
  mobileNav?: "menu" | "none";
} & AccountMenuProps;

// Tailwind only sees literal class strings, so each breakpoint spells out
// its full classes instead of interpolating the prefix.
const COLLAPSE_CLASSES = {
  sm: { burger: "sm:hidden", inline: "hidden sm:flex", overlay: "sm:hidden" },
  md: { burger: "md:hidden", inline: "hidden md:flex", overlay: "md:hidden" },
  lg: { burger: "lg:hidden", inline: "hidden lg:flex", overlay: "lg:hidden" },
  xl: { burger: "xl:hidden", inline: "hidden xl:flex", overlay: "xl:hidden" },
} as const;

const MOBILE_PANEL_ID = "dashboard-nav-mobile-panel";

export function DashboardNav({
  wordmark,
  navLinks,
  isActiveHref,
  tourAnchor,
  LinkComponent,
  collapseBelow = "sm",
  mobileNav = "menu",
  ...accountMenuProps
}: DashboardNavProps) {
  const collapse = COLLAPSE_CLASSES[collapseBelow];
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const Link = LinkComponent ?? ContextAppLink;
  const showMobileMenu = mobileNav === "menu";

  // I7: Escape closes the mobile panel, matching the tap-away scrim below.
  React.useEffect(() => {
    if (!mobileOpen || !showMobileMenu) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, showMobileMenu]);

  return (
    // Shares its border/bg/blur/z-index shape with LandingNav's header, but
    // `py-3.5` and `max-w-7xl` differ on purpose: this row also carries the
    // account menu, and its width matches the dashboard content cap (see this
    // component's README entry).
    <header className="border-border sticky top-0 z-20 border-b px-5 py-3.5 before:absolute before:inset-0 before:-z-10 before:bg-background/85 before:backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between">
        <div className="group/brand flex items-center gap-4">
          {showMobileMenu ? (
            <button
              type="button"
              aria-label="Mobile navigation menu"
              aria-expanded={mobileOpen}
              aria-controls={MOBILE_PANEL_ID}
              data-tour="nav-menu"
              className={cn(
                "focus-visible:ring-ring/50 relative inline-flex items-center justify-center rounded-md p-1.5 outline-none focus-visible:ring-2 pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-11 pointer-coarse:after:-translate-x-1/2 pointer-coarse:after:-translate-y-1/2 pointer-coarse:after:content-['']",
                collapse.burger,
              )}
              onClick={() => setMobileOpen((open) => !open)}
            >
              <Menu className="size-5" />
            </button>
          ) : null}
          {wordmark}
          {/* A festive ornament hangs past the wordmark without taking room, so
              the links move over only while one is there. */}
          <nav className={cn("items-center gap-4 group-has-[.festive-beside]/brand:ms-5", collapse.inline)}>
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                data-tour={tourAnchor ? tourAnchor(link.href) : undefined}
                aria-current={isActiveHref?.(link.href) ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 font-medium text-muted-foreground hover:bg-secondary hover:text-foreground",
                  isActiveHref?.(link.href) &&
                    "bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <AccountMenu {...accountMenuProps} LinkComponent={LinkComponent} />
      </div>

      {showMobileMenu && mobileOpen ? (
        <>
          {/* Tap-away scrim (I7). Out of the tab order: Escape (above) and the
              panel's own links are the keyboard ways to dismiss it. */}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close navigation menu"
            className={cn(
              "bg-foreground/20 fixed inset-0 z-10 cursor-default",
              collapse.overlay,
            )}
            onClick={() => setMobileOpen(false)}
          />
          <nav
            id={MOBILE_PANEL_ID}
            aria-label="Mobile navigation menu"
            className={cn(
              "border-border bg-background absolute inset-x-0 top-full z-20 flex flex-col gap-1 border-b p-3",
              collapse.overlay,
            )}
          >
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                data-tour={tourAnchor ? tourAnchor(link.href) : undefined}
                aria-current={isActiveHref?.(link.href) ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center rounded-lg px-2 py-2 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  isActiveHref?.(link.href)
                    ? "bg-primary/10 text-primary"
                    : "text-foreground hover:bg-secondary",
                )}
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </>
      ) : null}
    </header>
  );
}
