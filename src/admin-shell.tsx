import * as React from "react";
import { ArrowLeft } from "lucide-react";
import { cn } from "./lib/utils";
import { LABEL, FOCUS_RING } from "./recipes";
import { AdminTabStrip } from "./admin-tab-strip";
import { ADMIN_WIDTH } from "./admin-width";

export type AdminShellLinkProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
};

export type AdminShellProps = {
  wordmark: React.ReactNode;
  /** `adminTabs(manifest)` can be passed as it is. */
  tabs: { id?: string; href: string; label: string }[];
  /** Current path; the kit passes `usePathname()` so this package needs no router. */
  pathname: string;
  /** Right side of the header, e.g. an attention bell and sign-out. */
  actions?: React.ReactNode;
  /** Label beside the wordmark. Defaults to "Admin". */
  badge?: React.ReactNode;
  /** Link to the Merqo staff portal, shown before `actions`. */
  hubHref?: string;
  /** Defaults to "Merqo admin". */
  hubLabel?: string;
  /** The staff account control, always last in the header. Give it a 44px target. */
  account?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  /** Pass `next/link`'s `Link` to keep client-side navigation. */
  LinkComponent?: React.ComponentType<AdminShellLinkProps>;
  children?: React.ReactNode;
  className?: string;
};

function DefaultLink(props: AdminShellLinkProps) {
  return <a {...props} />;
}

// The longest matching tab wins, so an "Overview" tab at the admin root is
// not also active on every nested page.
function activeHref(tabs: AdminShellProps["tabs"], pathname: string): string | undefined {
  let best: string | undefined;
  for (const { href } of tabs) {
    const hit = pathname === href || pathname.startsWith(href.endsWith("/") ? href : `${href}/`);
    if (hit && (best === undefined || href.length > best.length)) best = href;
  }
  return best;
}

// Without a hub link or account the header keeps its single-row markup.
function HeaderEnd({
  hubHref,
  hubLabel,
  actions,
  account,
}: Pick<AdminShellProps, "hubHref" | "hubLabel" | "actions" | "account">) {
  if (!hubHref && !account) {
    return actions ? <div className="flex items-center gap-2">{actions}</div> : null;
  }
  return (
    <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-2">
      {hubHref ? (
        <a
          href={hubHref}
          className={`${FOCUS_RING} text-muted-foreground hover:bg-muted inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold whitespace-nowrap transition-colors`}
        >
          {hubLabel}
        </a>
      ) : null}
      {actions}
      {account}
    </div>
  );
}

export function AdminShell({
  wordmark,
  tabs,
  pathname,
  actions,
  badge = "Admin",
  hubHref,
  hubLabel = "Merqo admin",
  account,
  backHref,
  backLabel = "Back to dashboard",
  LinkComponent,
  children,
  className,
}: AdminShellProps): React.ReactElement {
  const Link = LinkComponent ?? DefaultLink;
  const active = activeHref(tabs, pathname);
  // Only these two can crowd a phone header, so only they make the row wrap.
  const wraps = Boolean(hubHref || account);

  return (
    <div className={cn("min-h-screen", className)}>
      <header className="border-border bg-background/85 sticky top-0 z-20 border-b py-3.5 backdrop-blur-md">
        <div
          className={cn(
            ADMIN_WIDTH,
            "flex items-center justify-between gap-3 px-5",
            wraps && "flex-wrap gap-y-1",
          )}
        >
          <div className="flex items-center">
            {wordmark}
            <span className={cn(LABEL, "ml-2 rounded bg-muted px-1.5 py-0.5 text-xs")}>
              {badge}
            </span>
          </div>
          <HeaderEnd
            hubHref={hubHref}
            hubLabel={hubLabel}
            actions={actions}
            account={account}
          />
        </div>
      </header>
      <AdminTabStrip
        active={active}
        items={JSON.stringify([backHref && backLabel, tabs.map((tab) => [tab.href, tab.label])])}
      >
        {backHref ? (
          <Link
            href={backHref}
            className={`${FOCUS_RING} mr-2 inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted`}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {backLabel}
          </Link>
        ) : null}
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={tab.href === active ? "page" : undefined}
            className={cn(
              FOCUS_RING,
              "inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors",
              tab.href === active
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </AdminTabStrip>
      {children}
    </div>
  );
}
