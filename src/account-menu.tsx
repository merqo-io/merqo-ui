"use client";

import * as React from "react";
import { ContextAppLink } from "./app-link-provider";
import {
  CreditCard,
  ExternalLink,
  HelpCircle,
  LayoutGrid,
  LogOut,
  MessageSquarePlus,
  Monitor,
  Moon,
  Settings as SettingsIcon,
  Sun,
  Type,
  User as UserIcon,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "next-themes";

import { AvatarIdentity } from "./avatar";
import { FeedbackSheet, type FeedbackData } from "./feedback-sheet";
import { festivePreference } from "./festive-preference";
import { TierChip } from "./tier-chip";
import { HelpSheet, type SupportRequest } from "./help-sheet";
import { isRedirectError } from "./redirect-error";
import { tierLabel } from "./tier-label";
import { useAsyncAction } from "./use-async-action";
import { useFestiveSwitch } from "./use-festival";
import { type ScreenScaleStep, useScreenScale } from "./use-screen-scale";
import { cn } from "./lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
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
   * the root font size even while the menu is closed. Omit to hide the row.
   * A page must have one owner of the root size: do not also mount another
   * text size control (such as qkit's board or display) alongside it. */
  textSizeKey?: string;
  /** When set, the menu shows a "Festive decorations" Subtle / Colour / Off row
   * while a festival run is on. The choice is saved on the device and applies to every
   * festive component at once. */
  festiveSwitch?: boolean;
  preferences?: AccountMenuPreference[];
}

export interface AccountMenuPreferenceOption {
  label: string;
  icon: LucideIcon;
  onSelect: (event: Event) => void;
  disabled?: boolean;
  // When any option sets this, the options render as a radio group.
  checked?: boolean;
}

export interface AccountMenuPreference {
  id: string;
  label: string;
  icon: LucideIcon;
  valueLabel: string;
  options: AccountMenuPreferenceOption[];
}

function PreferenceSubmenu({ preference }: { preference: AccountMenuPreference }) {
  const { label, icon: Icon, valueLabel, options } = preference;
  const isRadio = options.some((option) => option.checked !== undefined);
  const renderOption = (option: AccountMenuPreferenceOption) => {
    const OptionIcon = option.icon;
    const content = (
      <>
        <OptionIcon className="size-4" />
        {option.label}
      </>
    );
    return isRadio ? (
      <DropdownMenuRadioItem
        key={option.label}
        value={option.label}
        className={MENU_PRESS}
        disabled={option.disabled}
        onSelect={option.onSelect}
      >
        {content}
      </DropdownMenuRadioItem>
    ) : (
      <DropdownMenuItem
        key={option.label}
        className={cn("min-h-11 sm:min-h-0", MENU_PRESS)}
        disabled={option.disabled}
        onSelect={option.onSelect}
      >
        {content}
      </DropdownMenuItem>
    );
  };
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className={MENU_PRESS}>
        <span className="flex items-center gap-2">
          <Icon className="size-4" />
          {label} · {valueLabel}
        </span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        {isRadio ? (
          <DropdownMenuRadioGroup value={options.find((option) => option.checked)?.label ?? ""}>
            {options.map(renderOption)}
          </DropdownMenuRadioGroup>
        ) : (
          options.map(renderOption)
        )}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

// A short list keeps the dropdown scannable; the finer small steps are for
// full-screen displays that use ScreenSizeControl.
const MENU_SCALES: readonly ScreenScaleStep[] = [0.75, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2];

// Presets keep the menu open so the vendor sees the size change live.
function textSizePreference(state: ReturnType<typeof useScreenScale>): AccountMenuPreference {
  return {
    id: "text-size",
    label: "Text size",
    icon: Type,
    valueLabel: `${state.percent}%`,
    options: MENU_SCALES.map((scale) => {
      const percent = Math.round(scale * 100);
      return {
        label: scale === 1 ? "100% (Default)" : `${percent}%`,
        icon: Type,
        checked: scale === state.scale,
        onSelect: (event: Event) => {
          event.preventDefault();
          state.set(scale);
        },
      };
    }),
  };
}

function PreferencesGroup({
  textSize,
  festive,
  preferences = [],
}: {
  textSize?: AccountMenuPreference | null;
  festive?: AccountMenuPreference | null;
  preferences?: AccountMenuPreference[];
}) {
  const { theme, setTheme } = useTheme();
  const { label: themeLabel, Icon: ThemeIcon } = themePresentation(theme);
  const themePreference: AccountMenuPreference = {
    id: "theme",
    label: "Theme",
    icon: ThemeIcon,
    valueLabel: themeLabel,
    options: [
      { label: "Light", icon: Sun, checked: theme === "light", onSelect: () => setTheme("light") },
      { label: "Dark", icon: Moon, checked: theme === "dark", onSelect: () => setTheme("dark") },
      { label: "System", icon: Monitor, checked: theme === "system", onSelect: () => setTheme("system") },
    ],
  };
  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Preferences</DropdownMenuLabel>
      {[themePreference, textSize, festive, ...preferences].map((preference) =>
        preference ? <PreferenceSubmenu key={preference.id} preference={preference} /> : null,
      )}
    </DropdownMenuGroup>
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
    <DropdownMenuSubContent>{getHelp.items.map(item => <DropdownMenuItem key={item.href} asChild className={MENU_PRESS}><Link href={item.href}><ExternalLink className="size-4" />{item.label}</Link></DropdownMenuItem>)}</DropdownMenuSubContent>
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

// The hook runs here, outside the dropdown content, because that content
// unmounts on close and the hook restores the root font size on unmount.
export function AccountMenu({ textSizeKey, festiveSwitch, ...props }: AccountMenuProps) {
  const textSize = useScreenScale(textSizeKey ?? null);
  const festive = useFestiveSwitch();
  return (
    <AccountMenuBody
      {...props}
      textSize={textSizeKey ? textSizePreference(textSize) : null}
      festive={festiveSwitch && festive.running ? festivePreference(festive) : null}
    />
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
  preferences,
  textSize,
  festive,
}: Omit<AccountMenuProps, "textSizeKey" | "festiveSwitch"> & {
  textSize?: AccountMenuPreference | null;
  festive?: AccountMenuPreference | null;
}) {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [feedbackOpen, setFeedbackOpen] = React.useState(false);
  const [helpOpen, setHelpOpen] = React.useState(false);
  const Link = LinkComponent ?? ContextAppLink;

  // Keep failures visible until sign-out succeeds or the menu closes.
  const signOut = useAsyncAction(signOutAction);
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
                    <a href={kit.href}><ExternalLink className="size-4" />{kit.label}</a>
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

          <DropdownMenuSeparator />

          <PreferencesGroup textSize={textSize} festive={festive} preferences={preferences} />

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
