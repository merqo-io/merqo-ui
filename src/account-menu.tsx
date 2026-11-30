"use client";

import * as React from "react";
import { ContextAppLink } from "./app-link-provider";
import {
  CreditCard,
  HelpCircle,
  LayoutGrid,
  LogOut,
  MessageSquarePlus,
  Monitor,
  Moon,
  Settings as SettingsIcon,
  Sun,
  User as UserIcon,
} from "lucide-react";
import { useTheme } from "next-themes";

import { AvatarIdentity } from "./avatar";
import { FeedbackSheet, type FeedbackData } from "./feedback-sheet";
import { TierChip } from "./tier-chip";
import { HelpSheet, type SupportRequest } from "./help-sheet";
import { isRedirectError } from "./redirect-error";
import { tierLabel } from "./tier-label";
import { useAsyncAction } from "./use-async-action";
import { useScreenScale } from "./use-screen-scale";
import { cn } from "./lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "./ui/sheet";

// Radix highlights on pointer hover and keyboard focus only; a touch press needs its own state.
const MENU_PRESS = "active:bg-accent active:text-accent-foreground";

export type AccountMenuGetHelp =
  | { type: "mailto"; address: string }
  | { type: "drawer"; content: React.ReactNode }
  | {
      type: "form";
      onSubmit: (data: SupportRequest) => Promise<void>;
      categories?: { value: string; label: string }[];
    }
  | { type: "submenu"; items: { label: string; href: string }[] };

export type AccountMenuLinkProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
};

export interface AccountMenuProps {
  /** `tier` may be a raw plan value ("qkit", "pro") or a display label
   * ("Pro"); it is normalised with `tierLabel` and shown as "Plan · {label}". */
  vendor: { name: string; avatarUrl?: string; tier?: string; subtitle?: string };
  signOutAction: () => Promise<void>;
  kitLocalSettingsHref?: string;
  showPlanItem?: boolean;
  getHelp: AccountMenuGetHelp;
  onFeedbackSubmit: (data: FeedbackData) => Promise<void>;
  /** Analytics tag forwarded to the internal FeedbackSheet's `source`. */
  feedbackSource?: string;
  /** Analytics tag forwarded to the internal FeedbackSheet's `metric`. */
  feedbackMetric?: string;
  /** Forwarded to the internal FeedbackSheet's `showNps`. */
  showNps?: boolean;
  /** Forwarded to the internal FeedbackSheet's `npsLabel`. */
  feedbackNpsLabel?: string;
  /** Optional hook for a consuming kit's own toast/notification on async failure (e.g. a failed sign-out). */
  onError?: (error: unknown) => void;
  /** Shown under Sign out when the failure carries no message of its own. */
  errorMessage?: string;
  /** One extra menu link. `icon` is a component (not an element) so the menu
   * applies the shared `size-4`. `placement` "top" puts it first in the menu,
   * above Switch products and Profile; the default sits after Feedback. */
  extraLink?: {
    href: string;
    label: string;
    icon?: React.ComponentType<{ className?: string }>;
    placement?: "top" | "default";
  };
  /** Plan shown as a `TierChip` next to the vendor name in the dropdown header (only shown when vendor.subtitle is also set). Raw plan value or display label. */
  tier?: string;
  /** Replaces the default `TierChip` with your own badge; takes precedence over `tier`. */
  tierBadge?: React.ReactNode;
  /** Other kits in the Merqo family this vendor can switch to — SSO
   * already signs them in everywhere, this just adds the navigation.
   * Rendered as a "Switch products" submenu at the top of the menu.
   * Omit or pass an empty array to hide the entry entirely. Links are
   * always plain `<a>` regardless of `LinkComponent` — they navigate to
   * a different kit's own deployment, not an in-app route. */
  switchKits?: { label: string; href: string }[];
  /**
   * Component used to render internal menu links (Profile/Settings/Plan/
   * help submenu items/extraLink) — defaults to a plain `<a>` so this
   * package stays framework-agnostic. Next.js consumers should pass
   * `next/link`'s `Link` here to avoid a full page reload on click. The
   * `mailto:` "Get help" item always stays a plain `<a>` — it never
   * navigates the page, so there's nothing to fix there.
   */
  LinkComponent?: React.ComponentType<AccountMenuLinkProps>;
  /** `localStorage` key for the text size choice (e.g. `"qkit:scale:board"`).
   * When set, the menu shows a "Text size" row and applies the saved scale to
   * the root font size even while the menu is closed. Omit to hide the row. */
  textSizeKey?: string;
}

type TextSizeState = ReturnType<typeof useScreenScale>;

// Menu items, not plain buttons, so arrow keys reach them; onSelect prevents
// the menu from closing so the vendor can step through sizes.
function TextSizeRow({ state }: { state: TextSizeState }) {
  const stay = (action: () => void) => (event: Event) => {
    event.preventDefault();
    action();
  };
  const item = "min-w-11 justify-center px-3 pointer-coarse:min-h-11";
  return (
    <div role="group" aria-label="Text size" className="flex items-center justify-between gap-2 px-2 py-1">
      <span className="text-sm">Text size</span>
      <div className="flex items-center gap-1">
        <DropdownMenuItem
          className={cn(item, MENU_PRESS)}
          disabled={!state.canDecrease}
          aria-label="Smaller text"
          onSelect={stay(state.decrease)}
        >
          A-
        </DropdownMenuItem>
        <DropdownMenuItem
          className={cn(item, MENU_PRESS, "tabular-nums")}
          disabled={state.percent === 100}
          aria-label="Reset text size"
          onSelect={stay(state.reset)}
        >
          {state.percent}%
        </DropdownMenuItem>
        <DropdownMenuItem
          className={cn(item, MENU_PRESS)}
          disabled={!state.canIncrease}
          aria-label="Larger text"
          onSelect={stay(state.increase)}
        >
          A+
        </DropdownMenuItem>
      </div>
    </div>
  );
}

const DEFAULT_SIGN_OUT_ERROR =
  "Could not sign out. Check your connection and try again.";

function toErrorMessage(error: unknown, fallback = DEFAULT_SIGN_OUT_ERROR): string {
  return error instanceof Error ? error.message : fallback;
}

function TierSlot({ tier, tierBadge }: { tier?: string; tierBadge?: React.ReactNode }) {
  if (tierBadge) return <>{tierBadge}</>;
  return tier ? <TierChip tier={tier} /> : null;
}

function themePresentation(theme: string | undefined) {
  if (theme === "light") return { label: "Light", Icon: Sun };
  if (theme === "dark") return { label: "Dark", Icon: Moon };
  return { label: "System", Icon: Monitor };
}

function HelpMenuEntry({ getHelp, Link, openHelp }: {
  getHelp: AccountMenuGetHelp;
  Link: React.ComponentType<AccountMenuLinkProps>;
  openHelp: () => void;
}) {
  if (getHelp.type === "mailto") return (
    <DropdownMenuItem asChild className={MENU_PRESS}><a href={`mailto:${getHelp.address}`}><HelpCircle className="size-4" />Get help</a></DropdownMenuItem>
  );
  if (getHelp.type === "drawer" || getHelp.type === "form") return (
    <DropdownMenuItem className={MENU_PRESS} onSelect={openHelp}><HelpCircle className="size-4" />Get help</DropdownMenuItem>
  );
  return <DropdownMenuSub>
    <DropdownMenuSubTrigger className={MENU_PRESS}><span className="flex items-center gap-2"><HelpCircle className="size-4" />Get help</span></DropdownMenuSubTrigger>
    <DropdownMenuSubContent>{getHelp.items.map(item => <DropdownMenuItem key={item.href} asChild className={MENU_PRESS}><Link href={item.href}>{item.label}</Link></DropdownMenuItem>)}</DropdownMenuSubContent>
  </DropdownMenuSub>;
}

function HelpPanel({ getHelp, open, onOpenChange, onError }: {
  getHelp: AccountMenuGetHelp;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onError?: (error: unknown) => void;
}) {
  if (getHelp.type === "form") return <HelpSheet open={open} onOpenChange={onOpenChange} mode="form" onSubmit={getHelp.onSubmit} categories={getHelp.categories} onError={onError} />;
  if (getHelp.type === "drawer") return <Sheet open={open} onOpenChange={onOpenChange}><SheetContent><SheetHeader><SheetTitle>Get help</SheetTitle></SheetHeader><div className="px-4">{getHelp.content}</div></SheetContent></Sheet>;
  return null;
}

function planItemLabel(tier: string | undefined): string {
  return tier ? `Plan · ${tierLabel(tier)}` : "Plan";
}

function ExtraLinkItem({
  link,
  Link,
}: {
  link: NonNullable<AccountMenuProps["extraLink"]>;
  Link: React.ComponentType<AccountMenuLinkProps>;
}) {
  const Icon = link.icon;
  return (
    <DropdownMenuItem asChild className={MENU_PRESS}>
      <Link href={link.href}>
        {Icon ? <Icon className="size-4" /> : null}
        {link.label}
      </Link>
    </DropdownMenuItem>
  );
}

// The hook lives here, outside the dropdown content, because that content
// unmounts on close and the hook restores the root font size on unmount.
function AccountMenuWithTextSize({ textSizeKey, ...props }: AccountMenuProps & { textSizeKey: string }) {
  const textSize = useScreenScale(textSizeKey);
  return <AccountMenuBody {...props} textSizeRow={<TextSizeRow state={textSize} />} />;
}

export function AccountMenu(props: AccountMenuProps) {
  const { textSizeKey, ...rest } = props;
  return textSizeKey ? (
    <AccountMenuWithTextSize {...rest} textSizeKey={textSizeKey} />
  ) : (
    <AccountMenuBody {...rest} />
  );
}

function AccountMenuBody({
  vendor,
  signOutAction,
  kitLocalSettingsHref,
  showPlanItem = true,
  getHelp,
  onFeedbackSubmit,
  feedbackSource,
  feedbackMetric,
  showNps,
  feedbackNpsLabel,
  onError,
  errorMessage,
  extraLink,
  tier,
  tierBadge,
  switchKits,
  LinkComponent,
  textSizeRow,
}: Omit<AccountMenuProps, "textSizeKey"> & { textSizeRow?: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [feedbackOpen, setFeedbackOpen] = React.useState(false);
  const [helpOpen, setHelpOpen] = React.useState(false);
  const Link = LinkComponent ?? ContextAppLink;

  // Keep failures visible until sign-out succeeds or the menu closes.
  const signOut = useAsyncAction(signOutAction);
  const { theme, setTheme } = useTheme();
  const { label: themeLabel, Icon: ThemeIcon } = themePresentation(theme);

  const extraLinkItem = extraLink ? <ExtraLinkItem link={extraLink} Link={Link} /> : null;
  const extraLinkOnTop = extraLink?.placement === "top";

  return (
    <>
      <DropdownMenu
        open={menuOpen}
        onOpenChange={(open) => {
          setMenuOpen(open);
          // Reopening the menu starts a fresh sign-out attempt.
          if (!open) signOut.reset();
        }}
      >
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Account menu"
            data-tour="nav-account"
            className="focus-visible:ring-ring/50 -m-1.5 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full outline-none transition-opacity focus-visible:ring-2 active:opacity-70 motion-reduce:transition-none sm:m-0 sm:min-h-0 sm:min-w-0"
          >
            <AvatarIdentity
              name={vendor.name}
              avatarUrl={vendor.avatarUrl}
              label={vendor.subtitle ?? null}
            />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {vendor.subtitle && (
            <>
              <DropdownMenuLabel className="text-muted-foreground flex items-center gap-2 text-xs font-normal">
                <span className="min-w-0 wrap-anywhere">{vendor.subtitle}</span>
                <TierSlot tier={tier} tierBadge={tierBadge} />
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
            </>
          )}
          {extraLinkOnTop ? extraLinkItem : null}

          {switchKits && switchKits.length > 0 ? (
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className={MENU_PRESS}>
                <span className="flex items-center gap-2">
                  <LayoutGrid className="size-4" />
                  Switch products
                </span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {switchKits.map((kit) => (
                  <DropdownMenuItem key={kit.href} asChild className={MENU_PRESS}>
                    <a href={kit.href}>{kit.label}</a>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          ) : null}

          <DropdownMenuItem asChild className={MENU_PRESS}>
            <Link href="/dashboard/profile">
              <UserIcon className="size-4" />
              Profile
            </Link>
          </DropdownMenuItem>

          {kitLocalSettingsHref ? (
            <DropdownMenuItem asChild className={MENU_PRESS}>
              <Link href={kitLocalSettingsHref}>
                <SettingsIcon className="size-4" />
                Settings
              </Link>
            </DropdownMenuItem>
          ) : null}

          {showPlanItem ? (
            <DropdownMenuItem asChild className={MENU_PRESS}>
              <Link href="/dashboard/plan">
                <CreditCard className="size-4" />
                {planItemLabel(vendor.tier)}
              </Link>
            </DropdownMenuItem>
          ) : null}

          <HelpMenuEntry getHelp={getHelp} Link={Link} openHelp={() => setHelpOpen(true)} />

          <DropdownMenuItem className={MENU_PRESS} onSelect={() => setFeedbackOpen(true)}>
            <MessageSquarePlus className="size-4" />
            Feedback
          </DropdownMenuItem>

          {extraLinkOnTop ? null : extraLinkItem}

          <DropdownMenuSub>
            <DropdownMenuSubTrigger className={MENU_PRESS}>
              <span className="flex items-center gap-2">
                <ThemeIcon className="size-4" />
                Theme · {themeLabel}
              </span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
                <DropdownMenuRadioItem value="light" className={MENU_PRESS}>
                  <Sun className="size-4" />
                  Light
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="dark" className={MENU_PRESS}>
                  <Moon className="size-4" />
                  Dark
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="system" className={MENU_PRESS}>
                  <Monitor className="size-4" />
                  System
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>

          {textSizeRow}

          <DropdownMenuSeparator />

          <DropdownMenuItem
            variant="destructive"
            className="active:bg-destructive/20"
            disabled={signOut.pending}
            onSelect={(event) => {
              // Keep the menu open ourselves; close it only on success.
              event.preventDefault();
              signOut
                .run()
                .then(() => setMenuOpen(false))
                .catch((err) => {
                  if (!isRedirectError(err)) onError?.(err);
                });
            }}
          >
            <LogOut className="size-4" />
            {signOut.pending ? "Signing out…" : "Sign out"}
          </DropdownMenuItem>
          {signOut.error ? (
            <p className="text-destructive px-2 py-1 text-xs" role="alert">
              {toErrorMessage(signOut.error, errorMessage)}
            </p>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <FeedbackSheet
        open={feedbackOpen}
        onOpenChange={setFeedbackOpen}
        onSubmit={onFeedbackSubmit}
        source={feedbackSource}
        metric={feedbackMetric}
        showNps={showNps}
        npsLabel={feedbackNpsLabel}
        onError={onError}
      />

      <HelpPanel getHelp={getHelp} open={helpOpen} onOpenChange={setHelpOpen} onError={onError} />
    </>
  );
}
