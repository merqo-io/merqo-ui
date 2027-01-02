# @merqo/ui

Shared structural/behavioral components for the merqo kit family
(LoopKit, merqo, PayKit, QKit, StockKit, PrintKit). Ships **no color, font-family, or
radius values** — every component styles itself with shadcn's semantic
Tailwind classes only, so each kit's own `globals.css` token values
drive the rendered brand color automatically.

> Note: the full design rationale lives in an internal spec
> (`docs/superpowers/specs/2026-08-04-merqo-ui-structural-package-design.md`)
> in the Merqo Business workspace. It is not included in this repo and is
> not reachable from a standalone clone — this README is the
> source of truth for consumers of the package.

Design rules for the kits' public pages (landing, about, FAQ, legal, guides):
[`docs/public-page-rules.md`](docs/public-page-rules.md).

## Install

No npm registry — installed as a git dependency, pinned to a tag:

```json
"dependencies": {
  "@merqo/ui": "github:merqo-io/merqo-ui#v0.93.0"
}
```

### Required Tailwind setup

Tailwind v4's automatic source detection skips `node_modules` by design, so
it will **never** see this package's `bg-primary`, `text-muted-foreground`,
`flex-1`, etc. classes unless a consuming kit points it there explicitly.
Without this step, `@merqo/ui` components will render completely unstyled.

Add an `@source` directive to your kit's `globals.css`, alongside the
`@import "tailwindcss";` line, pointing at this package's built `dist/`
output:

```css
@import "tailwindcss";
@source "../../node_modules/@merqo/ui/dist";
```

Adjust the relative path to match where your `globals.css` actually lives
relative to `node_modules`.

`sheet.tsx`, `dropdown-menu.tsx`, and `tooltip.tsx` use `animate-in` /
`slide-in-from-*` / `fade-out-*` utility classes that **do not exist in
stock Tailwind v4** - they're shipped by the
[`tw-animate-css`](https://www.npmjs.com/package/tw-animate-css) package.
Install it in the consuming kit and import it alongside Tailwind in
`globals.css`:

```css
@import "tailwindcss";
@import "tw-animate-css";
@source "../../node_modules/@merqo/ui/dist";
```

Without this, the Sheet/DropdownMenu/Tooltip open/close transitions silently
no-op (the classes just don't exist), which is easy to miss since nothing
errors - it just never animates.

### pnpm install-script allowlist

pnpm 11 blocks install scripts by default via an `allowBuilds` allowlist in
each consumer's `pnpm-workspace.yaml`. This package's `prepare` script runs
`npm run build`, which is what produces `dist/` (gitignored, not committed to
this repo). If a consuming kit's `pnpm-workspace.yaml` doesn't allowlist
`@merqo/ui`, the build gets silently blocked, the kit installs an empty
package, and you get a confusing module-resolution error instead of an
obvious build failure. Add an `allowBuilds` entry for `@merqo/ui` and
verify the built `dist/` actually appears in `node_modules/@merqo/ui/` —
this check is part of the first kit's migration onto this package.

### `next/image` remote patterns (only if you use `ImageUploader`)

`ImageUploader` never imports `next/image` — the package has no `next`
dependency, so its preview falls back to a plain `<img>`. To get real
Next.js image optimisation, pass your own renderer:

```tsx
import Image from "next/image";
import { ImageUploader } from "@merqo/ui";

<ImageUploader
  bucket="vendor-images"
  pathPrefix={vendorId}
  value={url}
  onChange={setUrl}
  onUpload={uploadToStorage}
  imageComponent={Image}
/>;
```

If you do, your kit **must** allowlist the storage host in
`next.config.ts`, or `next/image` throws at runtime the first time a vendor
uploads a photo:

```ts
// next.config.ts
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "<project-ref>.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};
```

This is exactly the gap that made merqo's local copy render a raw `<img>`
behind an eslint-disable. A kit with its own wrapper (e.g. QKit's
`MediaImage`, which marks `.svg` sources `unoptimized`) passes that wrapper
as `imageComponent` instead.

### `driver.js` (only if you use `DashboardTour`)

`DashboardTour` handles `driver.js` and its base stylesheet internally —
both are imported lazily, at tour-start time, inside the component itself.
Consumers don't need to install, import, or configure either one
themselves.

The scoped popover styling (the part that actually differs per kit —
background, radius, button colors) is injected automatically at runtime
via your kit's own theme tokens (`var(--popover)`, `var(--primary)`,
etc.) — no separate stylesheet to manage for that part either.

`DashboardTour` never generates or imports tour step content — keep your
own `tour-steps.ts` exactly as it is today, and pass its array as the
`steps` prop. `steps` accepts either a plain array, or a lazy resolver
function (`() => TourStep[]`) for kits that need SSR-safe mobile-vs-desktop
splitting — the resolver is called only at tour-start time, matching how
the kits currently resolve `isMobile` via `window.matchMedia`.

### Private repo auth for CI / deploys

This repo is currently **private**. A local `pnpm install` works because it
reuses your local SSH/HTTPS git credentials, but that doesn't carry over to
GitHub Actions or Vercel — those need their own authenticated access (a
GitHub App install or a scoped PAT) to fetch a git-tag dependency against a
private repo. Set this up before wiring any kit's CI or deploy pipeline to
install `@merqo/ui`, or the install step will fail there even though it
works locally.

## Components

- `InfoTooltip` — icon + hover/tap help with optional `triggerClassName`, `iconClassName`, and `contentClassName` overrides for compatible touch sizing and presentation. Parameterized `aria-label` (defaults
  to `"More info"`). `trigger?: "hover" | "tap"` (default `"hover"`). The
  default is a `Tooltip` that opens on hover, on keyboard focus and on tap, so
  it is reachable on phones and tablets: a second tap on the icon, a tap
  elsewhere or Escape closes it. Its content wraps at 20rem, or at the
  viewport width on a narrower screen; pass a `max-w-*` class in
  `contentClassName` to change that. `"tap"` switches to a click-only `Popover`,
  for longer content that should stay open until dismissed. In both modes the
  icon is drawn at 16px and, on a touch device (`pointer: coarse`), takes taps
  through a transparent 44px box centred on it, so nothing moves in the layout.
  That box reaches 14px past each edge of the icon: leave that much room, or
  size the trigger with `triggerClassName`, where it sits against another
  control. Needs Tailwind 4.1 or later for the `pointer-coarse` variant.
- `PasswordRequirementsHint({content?, ariaLabel?, triggerClassName?, contentClassName?})` — tap-to-show password policy (`PASSWORD_REQUIREMENTS_HINT`) built on `InfoTooltip`; drop it into the `passwordLabelSlot` of `LoginForm` or `ResetPasswordForm`: `<LoginForm passwordLabelSlot={(mode) => mode === "signup" ? <PasswordRequirementsHint /> : null} mapErrorObject={(e, ctx) => authErrorMessage(e, ctx)} />`
- `useAsyncAction` — pending-state hook that always resets, even on throw.
  Ships a companion `navigatingAway(): Promise<never>` — `await` it at the
  end of a success-and-navigate branch to keep `pending` true through the
  route transition instead of the button re-enabling mid-navigation.
- `usePolling(tick, {intervalMs, enabled, refetchOnFocus?})`: run `tick` (sync or async) every
  `intervalMs` while `enabled`. It ticks once at once, then on each interval,
  pauses while the tab is hidden (a pocketed phone stops hitting the server) and
  ticks again the moment the tab is visible. A tick that is still pending is not
  overlapped, and a rejected or throwing tick is retried on the next interval.
  `tick` is read through a ref, so a new closure each render does not restart the
  timer; only `intervalMs` and `enabled` do. To stop on a condition, flip
  `enabled` to false when it is met; cleanup also runs on unmount.
  `refetchOnFocus` (default false) also ticks when the window regains focus,
  for a desktop user switching back to the tab. A return fires both focus and
  visibilitychange, and the pair makes one call, not two. The in-flight guard,
  hidden-tab pause and `enabled` still apply.
  ```tsx
  const [done, setDone] = useState(false);
  usePolling(
    async () => {
      const s = await getStatus(id);
      if (s !== "pending") setDone(true);
    },
    { intervalMs: 3000, enabled: !done },
  );
  ```
  ```tsx
  usePolling(refresh, { intervalMs: 15_000, enabled: true, refetchOnFocus: true });
  ```
- `useLeaveGuard(when, message?)`: asks before the user leaves the page while
  `when` is true. A reload or closed tab raises the browser prompt, and a click
  on a link to another page, on this site or another, asks `window.confirm`
  first and stays put on Cancel (caught on the document in the capture phase,
  before a router link sees it). Same-page hash links, `download`, `target`
  other than `_self`, modified clicks and non-primary buttons are left alone.
  Returns `() => boolean` for navigation done in code: true when `when` is false
  or the user confirms. The default message is generic; pass your own. Listeners
  are removed when `when` turns false and on unmount. The Back button is not
  covered, since the App Router cannot hold it.
  ```tsx
  const confirmLeave = useLeaveGuard(dirty, "You have unsaved changes. Leave?");
  <Button onClick={() => confirmLeave() && router.push("/orders")}>Cancel</Button>
  ```
  An action that throws a Next.js `redirect()` is treated the same way:
  `pending` stays true, `error` stays null and `run()` still rejects with
  the redirect, so a server action that ends in `redirect("/login")` never
  shows as a failure. Every component here that takes `onError` skips it
  for a redirect (since v0.34.2).
- `isRedirectError(error)` — true when `error` is the one Next.js
  `redirect()` throws (a string `digest` starting `NEXT_REDIRECT;`).
  Matches by digest, so it imports nothing from Next.js. `notFound()` and
  the other HTTP fallbacks are not redirects and return false. Plain
  function, no React.
- `TwoColumnSections` — the profile/settings two-column flex-stack layout
  (never a CSS grid — see the component's test file for why).
- `Section` — visually-neutral field-group shell. Optional `icon: ReactNode` (an
  already-rendered element, e.g. `<Store className="size-5" />`, not a
  component reference), optional `eyebrow?: string`, title, optional
  `headingRef?: Ref<HTMLHeadingElement>` (points at the title and makes it
  focusable from code, with no visible outline), optional
  `description?: string`, optional `headerAside?: ReactNode` (sits at the far
  right of the header, centred on the title block, e.g. a status badge; it
  moves to its own line below the title when the header is too narrow for both),
  optional `tooltip?: ReactNode` (rich content, not
  just a string), shown behind an info icon beside the title that opens on
  hover, keyboard focus and tap. Kit-specific skins (e.g. a paper texture) layer on top via
  `className`, not baked into the component. Optional `wrapper?: (content:
ReactNode) => ReactNode` overrides the default `<section>` shell entirely
  (e.g. a kit's own bordered/textured card) — when set, `className` and the
  default bg-card/border classes don't apply.
  `surface?: "default" | "elevated" | "none"` picks the default shell: a flat in-page
  group (`rounded-xl border`, no shadow), the lifted `ElevatedCard` look
  (`surface="elevated"`, for the page's primary object), or no chrome (ignored with `wrapper`).
- `FeedbackSheet` / `HelpSheet` — drawer-based feedback and support forms.
  `HelpSheet` supports a plain `mailto:` mode for kits with no
  ticket-queue infra yet, or a real form mode. `FeedbackSheet` takes an
  optional `showNps?: boolean` to add a 0-10 recommend-score grid above the
  message field (score becomes required, message becomes optional). The grid
  is two rows of six at every width, under a visible question
  (`npsLabel?: string`, default "How likely are you to recommend us?") that
  is also the group's accessible name. Where a message is required, a blank
  Send shows "Write a message first" under the textarea and does not call
  `onSubmit`. After `onSubmit` resolves the sheet stays open on a
  "Feedback sent" (`HelpSheet`: "Message sent") confirmation with a Done
  button that closes it. A draft (message, score, category) is kept when the sheet is closed without sending and reset after a successful send. A rejected
  `onSubmit` is unchanged: inline error and `onError`.
  `HelpSheet`'s form mode takes an optional
  `categories?: {value, label}[]` to add a category radiogroup above the
  message field (an empty array behaves like no categories at all). Both
  take optional `title?`/`description?` overrides (each kit's own copy) —
  omit either for this package's own defaults. Both also take an optional
  `errorMessage?: string`, shown when a failed submit throws something with no
  message (default: "Could not send your message. Check your connection and
  try again."). Both pill grids share an
  shared `SegmentedControl` (`variant="pill"`) implementing the full WAI-ARIA "radio group"
  keyboard pattern — only the checked pill (or the first, before anything's
  checked) is a Tab stop; Left/Right/Up/Down move focus and selection
  between pills, wrapping at the ends, and Home/End jump to the first/last
  pill.
- `tierLabel(tier)` — maps a raw plan tier (`free`, `pro`, `qkit`, `paid`;
  case-insensitive) to its display label ("Free", "Pro", "Pro", "Pro"); the
  retired `starter` also reads "Pro"; other values are capitalised. `AccountMenu` applies it to `vendor.tier`.
  `AccountMenu`'s `extraLink` also takes an optional `icon` component
  (rendered at `size-4`) and `placement: "top"` to list it first.
- `AccountMenu` — the avatar dropdown alone (Profile, optional kit-local
  settings, optional Plan, Get help, Feedback, Sign out — always last,
  separated, destructive-styled). Reusable without the full nav shell. The
  trigger renders the cross-kit default avatar shape — a rounded-md ring
  avatar (image when `avatarUrl` is set, otherwise a 2-letter initials
  fallback) — no per-kit override needed. Takes an optional
  `extraLink?: {href, label}` for a kit-specific menu
  item, and forwards `showNps` (and `feedbackNpsLabel` as `npsLabel`) to its internal `FeedbackSheet` and
  `getHelp.categories` (when `getHelp.type === "form"`) to its internal
  `HelpSheet`. `vendor.subtitle?: string` (e.g. the signed-in email) shows
  next to the trigger avatar and as a header line above Profile — omit it
  for no identity text anywhere, matching pre-`subtitle` behavior. Optional
  `tierBadge?: ReactNode` renders next to the vendor name in the dropdown
  header (only when `vendor.subtitle` is also set). The trigger always
  carries `data-tour="nav-account"` for `DashboardTour` step targeting.
  Optional `textSizeKey?: string` (since v0.66.0) adds a "Text size" submenu to
  the Preferences group: one radio preset per `SCREEN_SCALE_STEPS` entry (75% to
  200%, "100% (Default)" for 1) that keeps the menu open so the change shows live,
  and applies the saved scale to the root font size even while the menu is closed.
  Omit it and the menu has no Text size row. A page must have one owner of the
  root size, so a screen with its own text size control (QKit board and display)
  should not also mount this row.
  Optional `preferences?: AccountMenuPreference[]` appends kit settings to the
  Preferences group, each `{ id, label, icon, valueLabel, options }` with options
  `{ label, icon, onSelect(event), disabled?, checked? }`. If any option sets
  `checked`, the options render as a radio group; otherwise as plain items. Call
  `event.preventDefault()` in `onSelect` to keep the menu open.

  Menu rules:
  - Every row is an icon (`size-4`) plus label with `gap-2`, using `MENU_PRESS`.
    The icon test in `src/account-menu-text-size.test.tsx` fails on any menu row
    or submenu option without an svg. Radio options keep their own icon too (the
    Text size presets use the `Type` icon) next to the radio indicator.
  - A setting with more than one value is a submenu whose trigger reads
    "Label · current value" (Theme, Text size). No inline control rows.
  - Settings live in the Preferences group. Add new ones through the config
    shape or the `preferences` prop.
  - Font sizes come from the type scale (`text-sm` rows, `text-xs` label).
  Optional `LinkComponent?: React.ComponentType<{href: string, ...}>` (since
  v0.10.0) renders Profile/Settings/Plan/help-submenu-items/`extraLink`
  through it instead of a plain `<a>` — pass `next/link`'s `Link` in a
  Next.js kit to avoid a full page reload on click, which can abort any
  in-flight fire-and-forget write (e.g. a "mark seen" call) started just
  before the click. Defaults to a plain `<a>` so the package stays
  framework-agnostic. The `mailto:` "Get help" item is always a plain
  `<a>` regardless — it never navigates the page, so there's nothing to fix.
  Since v0.18.0, a Light/Dark/System theme control (`next-themes`' own
  `useTheme`) sits above Sign out, replacing any kit-local theme toggle —
  the one home for theme switching across the whole kit family. Since
  v0.19.0 it's a `DropdownMenuSub` (trigger reads "Theme · {current}"),
  matching the "Switch products"/"Get help" submenu pattern, so the menu
  shows one row instead of three always-expanded options. Consuming apps
  must wrap their root layout in `next-themes`' own
  `<ThemeProvider attribute="class">` — without it, `useTheme()` still
  renders safely (no crash), but `setTheme` is a no-op and the control does
  nothing.
- `PageContainer({width?, className?, ...divProps})` — the one dashboard page
  width rule. `width="full"` (default) is `w-full` with no cap of its own,
  since the kit layout's `<main>` already caps at `max-w-7xl` like
  `DashboardNav`; use it for data and list pages (orders, booths, insights,
  codes, printers, history, reports, overviews). `width="form"` is
  `mx-auto w-full max-w-lg md:max-w-4xl`; use it for profile, settings,
  plan, config, setup and single-record forms. Wrap `page.tsx` and its
  `loading.tsx` in the same `PageContainer` width so the skeleton and the
  page cannot diverge and the width does not jump on load. Plain
  structural component (no `"use client"`); `className` is merged and other
  div props are forwarded.
- `findPageWidthViolations(source: string): string[]` — server-safe,
  framework-free guard. Returns `"line N: <class>"` for each literal
  `max-w-*` class (any variant prefix, arbitrary values included) in the
  source, including inside a `<PageContainer className>`, so a kit cannot
  override the shared width. Classes built dynamically (such as
  `max-w-${x}`) are not caught, and `max-w-*` text in comments or strings is
  flagged too. A kit adds
  one vitest test that globs `src/app/dashboard/**/{page,loading}.tsx`,
  reads each file and asserts the result is empty.
- `DashboardNav` — the full sticky-topbar shell (burger-left/avatar-right
  at every viewport). Composes `AccountMenu`, forwarding its own
  `LinkComponent` prop down to it. Links in the burger panel are at least
  44px tall, and every link shows a focus ring. The burger always carries
  `data-tour="nav-menu"`. Optional `tourAnchor?: (href) => string` stamps
  `data-tour` on each nav link; optional `isActiveHref?: (href) => boolean`
  applies the cross-kit default active styling — a primary-tinted pill —
  and `aria-current="page"` — both injected, since this package has no
  router dependency of its own. The header's inner row is capped at
  `max-w-7xl`/centered (since v0.9.0) to match the content area every kit
  renders below it — a kit rendering wider content below the nav will look
  misaligned again unless its own `<main>` also caps at `max-w-7xl`.
  Wrap page content in `PageContainer` so the width rule lives in one place.
  Optional `LinkComponent?: React.ComponentType<{href: string, ...}>` (since
  v0.10.0) renders each nav link (desktop and mobile) through it instead of
  a plain `<a>` — same rationale as `AccountMenu`'s prop above. The mobile
  tap-away scrim is a `tabIndex={-1}` `<button>` named "Close navigation
  menu" (since v0.35.0). Optional `collapseBelow?: "sm" | "md" | "lg" | "xl"`
  (since v0.38.0, default `"sm"`) sets the breakpoint below which links
  collapse into the burger menu. Optional `mobileNav?: "menu" | "none"`
  (default `"menu"`) set to `"none"` renders no burger, no mobile panel and
  no `data-tour="nav-menu"` anchor, for a kit that navigates on phone some
  other way (e.g. a bottom tab bar); inline links at or above the breakpoint
  and the account menu are unchanged.
- `LandingNav` — public-page nav shell: sticky header, shared shape
  (`z-20`; the translucent `bg-background/85` and `backdrop-blur-md` sit on a `before:` pseudo-element so the header is not a containing block for the fixed tap-away scrim), horizontal padding on the inner `<nav>`
  (`mx-auto max-w-6xl px-5`, so it shares an edge with content in the same
  container),
  `max-w-6xl` centered row. Slots `wordmark: ReactNode` and
  `end: ReactNode` keep each kit in control of its own wordmark markup and
  auth CTAs. Optional `links?: { label: string; href: string }[]` (plain
  data, rendered as `<a>`) are the secondary links (FAQ, About): inline from
  `sm` up, and below `sm` collapsed into a 44px burger button beside `end`
  that opens a full-width panel (Escape, a link click or a tap outside
  closes it). Without `links` the output is unchanged.

  ```tsx
  <LandingNav
    wordmark={<Wordmark />}
    links={[
      { label: "FAQ", href: "/#faq" },
      { label: "About", href: "/about" },
    ]}
    end={<a href="/login">Sign in</a>}
  />
  ```
- `LandingAccountNav` (client) — the signed-in end of a landing nav: a
  "Dashboard" ghost link (44px tall below `sm`; from `sm` up pulled to the
  nav links' 4px gap) followed by `AccountMenu`
  with Switch products (always on, from `getSwitchKits(kit)`), a Get help
  form, NPS feedback and Sign out. Props: `kit`, `dashboardHref` (required),
  `user: NavUser`, `signOutAction`, `actions: { submitSupport, submitFeedback }`
  (generic over the category union, so a kit action with a narrower union
  type-checks), `supportCategories` (value to label), optional `onError`
  (default: sonner `toast.error` with the error message) and `LinkComponent`.
  The `{ success: false, error }` result of an action is thrown as an
  `Error`, so the sheet shows it and `onError` runs. An unknown support
  category is sent as `"other"`; feedback is sent as
  `{ source: "vendor", nps, message }` with a trimmed, possibly empty-to-undefined message.
  `LinkComponent` is a component, so it can only be passed from a Client
  Component; passing `next/link` from a Server Component returns a 500.
  Mount `<AppLinkProvider component={Link}>` once in the kit's client
  providers file instead (see `AppLinkProvider`); the nav then picks the link
  up from context and the prop stays available as an override.
- `AppLinkProvider({component, children})` and `useAppLink()` (`"use client"`,
  `@merqo/ui/app-link-provider`) - set the router link once for every client
  export that takes `LinkComponent` (`AccountMenu`, `DashboardNav`,
  `LandingAccountNav`, `LoginForm`, `ResetPasswordForm`). Each resolves its
  link as the explicit `LinkComponent` prop, then the provided component,
  then a plain `<a>`, so nothing changes without a provider. A function cannot
  cross the Server to Client boundary as a prop, so this is the way to use
  `next/link` when a Server Component renders these exports. `useAppLink()`
  returns the provided component or `undefined`.

  ```tsx
  // app/providers.tsx
  "use client";
  import Link from "next/link";
  import { AppLinkProvider } from "@merqo/ui";

  export function Providers({ children }: { children: React.ReactNode }) {
    return <AppLinkProvider component={Link}>{children}</AppLinkProvider>;
  }
  ```

  Render `<Providers>` in the root layout around `{children}`.
- `toNavUser(authUser, vendorName?)` (server-safe, no `"use client"`) — maps
  `{ email, user_metadata }` to `NavUser` (`{ name, email?, avatarUrl? }`),
  or `null` for no user. Name: `vendorName`, `full_name`, `display_name`,
  email local part, then `"Account"`; blank and non-string values are
  skipped. `avatarUrl` is kept only when it is an `https:` URL.
  `LandingAccountNav` shows `user.name` (the stall name when `vendorName` is
  given) as the trigger label, not the email.
- `accountLabel(authUser, vendorName?)` (server-safe, no `"use client"`) —
  returns the same name chain as a string, `"Account"` at worst, and works
  with no auth user. Call it in a Server Component dashboard layout and pass
  the result as both `vendor.name` and `vendor.subtitle` so every kit shows
  the stall name: `const label = accountLabel(user, vendor.name)`.

  ```tsx
  // app/page.tsx (Server Component)
  import { LandingAccountNav, LandingNav, toNavUser } from "@merqo/ui";

  const navUser = toNavUser(user, vendor?.name);
  <LandingNav
    wordmark={<Wordmark />}
    end={
      navUser && (
        <LandingAccountNav
          kit="qkit"
          dashboardHref="/dashboard"
          user={navUser}
          signOutAction={signOut}
          actions={{ submitSupport, submitFeedback }}
          supportCategories={{ bug: "Bug", other: "Other" }}
        />
      )
    }
  />;
  ```
- `ImageUploader` — square (`thumb`) or wide (`banner`) image upload control
  whose preview fades in when it mounts (200ms, near-instant under reduced
  motion), with JPEG/PNG/WebP validation, a size cap, an injected browser-side resize
  step, and an injected storage write (`onUpload`) so the package stays
  backend-agnostic. `uploading` always resets — success, validation failure,
  or throw. Default `variant` is `"thumb"` — QKit's booth-banner usage
  **must** pass `variant="banner"` explicitly when migrating, or it will
  silently render as a small square with the wrong resize target. The
  preview `<img>` takes `previewAlt` (default "Uploaded image preview",
  since v0.35.0). The remove button has a 44px hit area on coarse
  pointers and the pending spinner stays still under reduced motion.
  Removing the image is immediate and shows a sonner toast, "Image removed"
  with an "Undo" action (8 seconds), then moves focus to the upload trigger.
  Undo calls `onChange` with the removed value; a deferred `blob:` preview
  stays pending until the toast closes, a new image is picked or the
  component unmounts, so Undo restores a still-committable image. Undo needs
  the kit to render a sonner `Toaster` (the `Providers` export does); without
  one, removal still works but offers no undo. Undo is withdrawn when the
  `value` prop is set to something else while the toast is open.
- `DashboardTour` — wires up `driver.js` (config, lifecycle, floating
  replay button, `driver.js` + its CSS both lazily self-imported) from an
  injected `steps` array/resolver, `onFirstSeen` callback, `isHomeRoute`,
  and `navigateHome` (animation and smooth scrolling are off under
  `prefers-reduced-motion`) — the tour mechanism is shared, tour content, routing,
  and "has this user seen it" persistence stay entirely kit-local. The
  replay button renders on every page (not just the tour's home route);
  replaying from elsewhere navigates home first, then auto-runs once
  landed. `onFirstSeen` fires once, immediately when an unseen user's tour
  auto-starts — never on replay, never on completion. Optional
  `onDestroyed: () => void` fires exactly once per tour run when it ends:
  completed, closed by the user, replaced by a replay, or torn down on
  unmount (a run that never reached `driver.js` does not fire), so a kit can
  drop a `body.driver-active` observer. Ships the full
  cross-kit popover CSS ruleset by default (title, description,
  progress-text, close/prev/next buttons, 4-directional arrow tinting) — a
  migrated kit can delete its own `tour.css` entirely. Popover base class is
  the generic `"tour-popover"`, not kit-specific.
- `DashboardTours` — route-matched router for kits with more than one
  dashboard page tour. Takes `tours: {id, route, steps}[]`, the caller's
  current `pathname`, `seenTourIds: string[]`, and `onFirstSeen: (tourId) =>
Promise<void>`, plus an optional `onDestroyed: (tourId) => void` that fires
  once when the active tour's run ends (same contract as `DashboardTour`).
  Picks the tour whose `route` most specifically matches
  `pathname` (longest match wins, so a nested route like
  `/dashboard/booths/abc123` still resolves to the `/dashboard/booths` tour)
  and mounts only that one via `DashboardTour` internally — a page with no
  matching tour renders nothing at all, no floating button. Each mounted
  tour always sees its own route as home (there's never a cross-page replay
  to resume, since the active tour is already the one matching the current
  route), so `DashboardTour`'s single-tour `isHomeRoute`/`navigateHome`
  cross-page-replay mechanism stays available for kits that only need one
  tour but isn't exercised here. `DashboardTour` itself is unchanged and
  still exported directly for that single-tour case.
- `VendorTelegramSection` — the vendor's Telegram alerts connection as one
  card with the same header as a `Section` (a send icon, "Just for you",
  "Telegram alerts" and the description; a "Connected" badge sits at the right
  of the header), then your `children`, then a divider and the footer: a muted
  note on the left and the buttons on the right. On a card too narrow for that
  (a container query, so the card's width and not the screen's), the note sits
  on its own line and the buttons fill the width in equal shares; a label too
  long for its share takes a full line. Disconnect is outlined in the
  destructive colour.
  `description?` replaces the default sentence; pass `""` for none when your
  `children` already say it. `connected: false` renders "Connect Telegram", which calls
  `onConnect` (mints a fresh deep-link token on demand, never on page load) and,
  once the link arrives, opens a "Connect Telegram" dialog with the QR code (an
  `<img>` data URI, never injected markup), short steps and an "Open Telegram"
  link. `deepLink` must be an `https://t.me/...` URL without userinfo or a
  port; any other value is reported through `onError` and no dialog opens.
  `linkLifetimeMinutes?` (default `30`, only with `connected: false`) is how
  long your token stays valid, counted from when the link arrives. After that
  the code and link are removed and "Get a new code" calls `onConnect` again in
  place. Tapping outside does not close the dialog; the X and Escape do, and
  the next open mints a new link. `onCheckConnection?` adds "Check connection"
  to the dialog, followed by "Not connected yet" if `connected` is still
  `false` afterwards. It also runs when the user returns to the page with the
  dialog open, and once, silently, when they close it. If it returns before the
  new state arrives (`router.refresh()`), wrap it in a transition and pass its
  pending state as `checking`. The dialog closes itself once `connected` is
  `true`. `connected: true` shows the badge, your `note?` (a short line such as
  when the last alert went out), your `actions?` (for example a "Send a test
  message" button; use a default-size outline `Button` to match) and an outline
  "Disconnect" button that opens a destructive `ConfirmDialog` ("Customers stop
  getting order updates on Telegram. You can connect again later.", or your
  `disconnectConsequence`) and calls `onDisconnect` only on confirm; if it
  throws, the dialog stays open showing the error. `connected: "unknown"` says
  the state could not be checked and offers only "Check again" (with
  `onCheckConnection`). `children` (the app's own alert settings) sit in the
  same card above the footer. `onError?` and `sectionWrapper?` (replaces the card shell) are
  optional. It is vendor-scoped and standing, unlike the customer-facing,
  single-use `CustomerTelegramConnect`.
- `fetchPlanCatalog(baseUrl, init?)` (since v0.39.0) — fetches merqo's public
  `GET {baseUrl}/api/plans` and returns a validated `PlanCatalog`
  (`{ plans: CatalogPlan[], event_pass: EventPass }`, types exported;
  `planCatalogSchema` is the zod schema, so `zod` must be installed). Prices
  are cents; `kind` and `kits` are free strings. It resolves to `null` on any
  failure (network error, timeout, non-2xx, invalid JSON, unexpected shape)
  and never throws. Defaults: `next: { revalidate: 300 }` and a 5 s abort
  signal; keys in `init` override them. `formatCatalogPrice(cents)` formats
  `1600` as `S$16`, `1333` as `S$13.33` and `15` as `15c`. The catalog's
  `event_pass` is `{ price_cents, days }` (a flat price for up to `days`
  consecutive days) and is the only shape the parser accepts; the retired
  per-cup shape makes the whole catalog resolve to `null`. No `"use client"`;
  call it from a Server Component.
- `PricingLadder` (since v0.39.0) — renders a `PlanCatalog` as a ladder of
  plan cards plus a separate Event Pass section, all with `rounded-lg`
  corners from the kit's `--radius`. Server-renderable, no
  billing toggle, and every amount comes from the catalog. Props:
  `catalog` (required); `highlight?: "qkit" | "all_access"` (default
  `"qkit"`; the emphasised card carries a "Recommended" label and
  `aria-current`; falls back to the other option when absent);
  `slugs?: string[]` (filter, catalog order kept);
  `descriptions?: Partial<Record<string, ReactNode>>` (per-slug override; free
  and paid plans default to a line listing what they include); `renderAction?: (plan) =>
  ReactNode` (the CTA in each card); `showEventPass?: boolean` (default
  `true`); `notice?: ReactNode` (a `role="note"` block above the ladder; nothing
  renders when omitted); `showFounders?: boolean` (default `true`; renders `FoundersSpots` on the
  `qkit` card from `catalog.founders`). The Event Pass
  line reads "S$14 per event, up to 3 days in a row, bought before the event". A plan with a zero monthly price shows "Free" and no annual line.
  Annual prices are plain amounts, never discounts. Replaces `PricingForm`,
  which was removed in v0.39.0.

  ```tsx
  // app/dashboard/plan/page.tsx (Server Component)
  import { fetchPlanCatalog, PricingLadder } from "@merqo/ui";

  export default async function PlanPage() {
    const catalog = await fetchPlanCatalog(process.env.MERQO_URL!);
    if (!catalog) return <p>Plans are unavailable right now. Try again soon.</p>;
    return (
      <PricingLadder
        catalog={catalog}
        slugs={["free", "qkit", "all_access"]}
        renderAction={(plan) => <ChoosePlanButton slug={plan.slug} />}
      />
    );
  }
  ```

- `PricingLadder` paywall options: an opt-in Monthly/Yearly toggle (default monthly, yearly badge
  "2 months free", `showBillingToggle` default `false` (its options are 44px tall); off keeps the plain price layout), `headline?: ReactNode | true`,
  `showComparison?: boolean` and `showFaq?: boolean` (both default `false`). The Founders price
  pair (`founders.monthly_cents` / `annual_cents`) shows in `FoundersSpots` via its `billing`
  prop only when the catalog carries it.
- `PlanComparisonTable`: `{ rows?, className? }` where `rows` is `{ feature, free, pro }[]`
  (default: the Free vs Pro rows). A semantic table with row and column headers.
- `PaywallFaq`: `{ rows?, title? }` where `rows` is `FaqRow[]` (default: trial, card, cancel,
  monthly vs yearly and Founders answers) rendered with `FaqRows`.
- `FoundersSpots` (since v0.65.0) — `{ founders, className? }` where `founders`
  is `PlanCatalog["founders"]`. A small `role="note"` block reading "Founders
  offer" and "Limited spots" (never the count, cap or an end date). Renders nothing when `founders` is missing, `open` is false or
  `spots_left` is 0. By default it shows no price. With `billing="monthly"` or
  `"yearly"` it adds the Founders price (`founders.monthly_cents` / `annual_cents`) when the
  catalog carries it; `billing="toggle"` only works inside `PricingLadder` with
  `showBillingToggle`. `PricingLadder` renders it on the Pro card automatically.

- `AuditLogTable` — renders a list of audit/activity entries
  (`{id, actor, action, target?, detail?, reason?, outcome?, createdAt}`) as a bordered
  row list: action (with `detail` as a secondary line when present),
  actor, target (an empty cell, announced as "No target" to screen readers, when omitted), and a right-aligned
  timestamp. From `sm` up the header and rows share one set of
  columns, so they line up whatever the rows hold; the actor column is the
  widest, and an email address too long for it breaks after "@" or "." first.
  `actor` is expected to already be a resolved display
  string (an email, a name) — this package has no auth/DB dependency,
  so resolving an `admin_id` to a human-readable actor is the caller's
  job, same as `ImageUploader`'s injected `onUpload`. Optional
  `formatAction?: (action: string) => string` maps a raw action string
  (e.g. `"set_vendor_plan"`) to a human label — omit it to render a
  humanised label (underscores and hyphens become spaces, first letter
  capitalised: `"set_vendor_plan"` becomes "Set vendor plan"). Optional `dateFormatter?: (date: Date) => string`
  overrides the default `Intl.DateTimeFormat` rendering. Optional
  `emptyState?: ReactNode` replaces the default "No activity recorded
  yet." message for a zero-row list. `targetLabel` (default "Target") names
  the target column.
  `reason` and `outcome` (`"started"`, `"completed"` or `"failed"`, the values
  `createAdminAction` writes to `detail.reason` and `detail.outcome`) are shown
  as text under the action. An entry with a `targetHref` shows its `target` as
  a link, rendered by `LinkComponent` (default a plain anchor; `next/link`
  fits). A high, severe or `strictAudit` action has two rows, one
  "Outcome: Started" and one with the result; a lone started row means the
  outcome is unknown.
- `StatTile` / `DeltaPill` — the label/value/delta content shared by every
  kit's stats strip. Deliberately ships with no outer card shell (border/
  background/padding/hover treatment) — three real kit implementations were
  compared and their outer wrapping diverged too much to unify; each caller
  wraps `StatTile` in its own container. `reverse?: boolean` swaps the
  default label-above-value order for value-above-label. `valueClassName?`/
  `captionClassName?` let a caller pick mono/display/plain instead of a
  fixed font. `delta?: number | null` renders the standard `DeltaPill`;
  `deltaSlot?: ReactNode` renders arbitrary content in the same slot instead
  (a breakdown-popover trigger, an icon) — mutually exclusive with `delta`.
  `valueTrailing?: ReactNode` renders content beside the value itself, for a
  richer indicator (e.g. a 3-state trend) that doesn't fit `DeltaPill`'s
  2-state up/down contract. `animateValue?: boolean` (off by default) counts
  the number from the one on screen to the new `value` over 500ms when it
  changes, keeping prefix, suffix, decimals and grouping; strings it cannot
  round-trip swap without counting, reduced motion shows the final value at
  once, and screen readers only get the final text. `DeltaPill` itself takes `size?: "xs" | "sm"`
  and `downClassName?` since real kits don't share identical pill sizing or
  down-state color. The up state is `bg-success/12 text-success`, so a kit
  must define `--success` and expose it as the `success` colour (QKit's
  `globals.css`: `--success` in `:root` and `.dark`, and `--color-success:
  var(--success)` in `@theme inline`; it also maps `--text-color-success`
  for the text). Without it the up pill renders with no tint. PayKit,
  LoopKit, StockKit and merqo have no `--success` yet and must add it when
  they move their pin. The token should give at least 4.5:1 for
  `text-success` on the 12% tint over the card, in light and dark. The
  caption sits at `mt-auto`, so in a grid of stretched cards the captions
  line up at the bottom.
- `StatusBadge<T>({status, config})` — the dot + bordered-pill status chip
  shared across kits; it is a label, so it has no shadow or hover state and
  is never a button. `config: Record<T,
{label, className}>` is caller-supplied (same "caller supplies the map"
  contract `AuditLogTable`'s `formatAction` established), so each kit keeps
  its own status set and colors — only the rendering shape (dot, border,
  tint) is shared; the label is `text-xs` medium, not uppercase. Extracted
  from QKit's original implementation over PrintKit's/PayKit's plain shadcn
  `Badge` uses, since QKit's was the one built on real semantic status
  tokens rather than raw Tailwind literals mixed in ad hoc.
- `DataTable<T>({rows, columns, getRowKey, emptyState?})` — the
  rows-of-columns table shell shared across kits' transaction/booking/job-
  history/vendor-list tables. Self-contained plain `<table>` + Tailwind
  (not a wrapper over each consumer's own shadcn `Table`), styled to match
  shadcn/ui's own `Table` primitives exactly, so it carries no cross-
  package import-path dependency — same reasoning as `AuditLogTable`.
  `columns: DataTableColumn<T>[]` (`{header, cell, align?, className?, id?}`) is
  caller-supplied, so this component owns only the table shell, never the
  domain columns. Deliberately not extended to kanban/card-grid list views
  (e.g. QKit's order board) — those are a genuinely different shape.
  `header` is text or any node; header text wraps at word boundaries (only a
  single overlong word breaks), `align: "end"` headers stay on one line, and
  the table scrolls horizontally when columns still do not fit. Set `id` as the
  React key when headers are nodes or repeat; it defaults to a string `header`,
  else the column index.
  **Data shapes.** Set `align: "end"` on numeric columns: the header and
  cells right-align (`text-end`), use tabular figures and stay on one line.
  `className: "text-right"` keeps working; `align: "end"` is preferred.
  Show cents with `<Money>` and times with `<Timestamp>` (or the plain
  `formatMoney`, `formatDate`, `formatDateTime` and `formatRelativeTime`
  helpers), all in Singapore time. `<Timestamp>` relative text renders the
  absolute time first so server and client markup match, then switches after
  mount. `AuditLogTable` now uses
  `formatDateTime` by default, so `dateFormatter` is only for a different
  format. Text cells wrap at word boundaries, and a string cell wraps any run longer than 16 characters without whitespace (an email, ID or URL) anywhere, so it never widens the
  table past a phone. Truncate only when the full value is one tap away;
  otherwise wrap.
- `BackButton({href, label, LinkComponent?})` — the "leave this page" nav
  button (real `Button` hit target, not a plain text link) used at the top
  of every kit's setup/edit sub-pages. `LinkComponent` defaults to a plain
  `<a>`, same opt-in-router-Link contract as `DashboardNav`'s own prop.
  Promoted 2026-09-16 after being found byte-identical in 2 of 4 kits and
  near-identical in the other 2 (one kit's own copy literally commented
  "Mirrors QKit's identical component").
- `SearchField({aria-label | aria-labelledby, placeholder?, value?,
  defaultValue?, onValueChange?, clearLabel?, size?, wrapperClassName?, className?,
  ...inputProps})` (`ref` forwarded to the input) — a `type="search"` `Input`
  with a leading search icon and a clear button. Controlled (`value` +
  `onValueChange`) or uncontrolled (`defaultValue`); `onValueChange(text)`
  fires on typing and with `""` on clear and Escape; `onChange` fires on typing
  only, so use `onValueChange` to observe a clear. `clearLabel` (default
  `"Clear search"`) names the clear button. The
  clear button ("Clear search") shows only while there is text, has a 44px
  hit area around a 16px icon, empties the field and returns focus to it;
  Escape does the same. The native WebKit cancel button is hidden so there is
  one clear control. An accessible name is required. `className` styles the
  input, `wrapperClassName` the wrapper (for example `sm:w-64`); `size="lg"`
  is the `Input` size. It does not debounce: debounce in the caller if the
  list is expensive. A form-submit search (LoopKit's customer search) can use
  it uncontrolled with `name="q"`.
- `PageHeader({eyebrow?, title, description?, children?, action?, back?,
  responsive?, className, ...rest})` — top of a dashboard/admin page:
  `back` slot, small-caps eyebrow, display-font h1, muted line
  (`description`, or `children` for the older call style) and a
  right-aligned `action` (below the title on a phone). The title is always
  `text-xl sm:text-2xl`; `responsive` is kept for compatibility and no longer changes it.
- `SegmentedControl<T extends string>({ariaLabel, options, value, onChange,
  size?, variant?, className?, optionClassName?})` — mutually exclusive
  options as a radiogroup (roving tabindex; arrows, Home and End; disabled
  options are skipped). `options` is `{value, label, ariaLabel?, disabled?}[]`;
  `value` may be `null`. `variant="track"` (default, `size` `sm`|`md`) is the
  bordered row with a tinted active pill that slides to the chosen option
  (200ms; near-instant under reduced motion, selection still updates);
  `"pill"` is a grid of bordered
  buttons (give it `className="grid-cols-11 gap-1"`).
  **Link mode:** pass `options` shaped `{label, href, selected?, ariaLabel?}[]`
  (hrefs should be unique) and no `value` or `onChange` (the types forbid mixing). It renders a
  `<nav aria-label>` of links (`LinkComponent`, default `a`, e.g. `next/link`)
  with `aria-current="page"` on the selected one, the same pill look and the
  same 44px coarse-pointer target, and no radio roles or arrow-key handling:
  `<SegmentedControl ariaLabel="Range" LinkComponent={Link} options={[{label: "Today", href: "?r=1", selected: r === "1"}, {label: "Week", href: "?r=7", selected: r === "7"}]} />`
- `TrendChart({points, formatValue, variant?, label, summary, className?})` —
  dependency-free SVG chart of a value per day, on a y axis that starts at zero.
  `points` are `{date: "YYYY-MM-DD", value, estimated?}`, oldest first, values
  zero or more, drawn evenly spaced (pass one per period; up to about 400).
  `variant="line"` (default) joins the values; `"step"` holds each across its
  day. Estimated stretches are dashed, and a legend line, the readout and the
  table say so in words. The readout starts on the latest point and follows a
  mouse, a touch drag (vertical swipes still scroll) or the keyboard (arrow
  keys, Home, End). The drawing is `role="img"` named by `summary`, which is
  not drawn: render it yourself if sighted users should read it too. A visually
  hidden table captioned `label` lists every point. No points renders the
  label and "Nothing to chart yet.". No animation.
- `StatCard` — `StatTile` (all its props) inside the `ElevatedCard` shell.
  Adds `icon` (label-row icon, ignored when `delta`/`deltaSlot` is set),
  `featured` (tinted card, primary value) and `className` for the card.
- `ConfirmDialog({trigger?, title, description, confirmLabel, cancelLabel?,
  pendingLabel?, variant?, consequence?, confirmPhrase?, body?, hideConfirm?, onConfirm, errorMessage?, open?, onOpenChange?})`
  — confirm/cancel alert dialog. `onConfirm` may be async: the dialog stays
  open and busy until it settles, closes on success, and on a throw stays
  open with the message inline (retry allowed). A Next.js redirect error is
  treated as navigation. Callers fire their own success toast inside
  `onConfirm`.
  `consequence` is what is permanently lost: shown after the description in
  full-strength text and announced with it. `confirmPhrase` adds a "Type
  <phrase> to confirm" field and keeps the confirm button disabled until the
  trimmed entry matches, ignoring case; Enter confirms once it matches. With
  a phrase set and no `variant`, the button is destructive.
  `body` is a node rendered between the header and the footer, outside the
  described node, so a form or custom control is valid DOM (it sits above the
  phrase field). `confirmDisabled` keeps the confirm button disabled, for
  example until a field in `body` is filled (say what is missing there), and
  `contentClassName` styles the panel. `hideConfirm` drops the confirm button, for a body that
  carries its own action such as a hold-to-close button; Cancel stays:
  `<ConfirmDialog hideConfirm body={<HoldToCloseButton />} ... />`

### Destructive actions

Pick the lightest tier that fits, and prefer undo over confirm whenever a
restore exists. A dialog is for permanent actions only, never for routine
reversible ones.

1. Reversible: act immediately, then offer `undoToast()` (see its entry below).
2. Irreversible (hard delete, refund, revoke): `ConfirmDialog` with
   `variant="destructive"` and a `consequence` that says what is lost and
   whether it can be recovered. The confirm label is the specific verb, such
   as "Delete booth", never "Yes" or "OK". Focus starts on Cancel.
3. High-stakes (wide blast radius, irreversible: cascading deletes, money
   leaving the vendor): add `confirmPhrase` so the vendor types the name of
   the thing first. The visible instruction beside the field explains why
   Confirm is disabled.

Hold-to-confirm is deliberately not offered. It is hard to operate with
gloves, one hand or assistive tech, and the tiers above already separate
routine, irreversible and high-stakes actions.

- `EmptyState({icon?, media?, preview?, title, description?, children?, actions?, className, size?, role?})`
  — dashed "nothing here yet" card with up to two actions, built on the
  shadcn `Empty` parts. An empty state shows the shape of what will be there,
  not a mood icon. `preview` takes sample rows (for example `Item` rows) that
  render faded, inert and `aria-hidden` above the title. `media` is an image
  or illustration in a fixed 16:9 frame (clipped, `rounded-lg`) and wins over
  `icon`; `icon` stays a bare muted glyph, never a tinted tile. `size="compact"`
  is for a one-line message inside a list or card ("No vendors yet."): it has
  no border or background of its own, and the title is a muted `<p>` instead
  of the `<h2>`. The default keeps its dashed border, which reads as a slot
  to fill. `role` is passed to the root, for example `role="status"`.
- `DataTable` also takes `caption?: string`, an accessible name for the
  table that screen readers read and nothing draws. Cells and headers wrap
  long text instead of staying on one line, so a 360px phone shows every
  value; add `whitespace-nowrap` in a column's `className` to keep a short
  value on one line.
- `DataTable` also takes `stickyFirstColumn?: boolean` (off by default), which
  keeps the first column in view while the table scrolls sideways. The scroll
  area becomes a keyboard stop named by `caption` (else "Table"), a shade on the
  right edge shows there is more, and the pinned column is at most 9rem wide on
  a phone. It is painted `bg-background`; on another surface, give that column a
  `className` such as `"bg-card"`. The region's `scroll-padding-left` follows
  the pinned width, so keyboard focus is not hidden behind the column. The
  table still renders in a Server Component.
- `DataTable` also takes `pagination?: {page, pageSize, onPageChange, labels?}`
  (1-based, clamped): it shows one page of `rows` with previous / next
  buttons (44px) and a "Page x of y" line, and omits the pager when
  everything fits on one page. `emptyState` accepts text or any node. Pair it
  with `useDataTablePage(total, pageSize)` from `DataTablePager`'s module
  for the page state. A table without `pagination` stays free of client
  code and can render in a Server Component.
- `DataTablePager({page, pageCount, onPageChange, labels?})` and
  `useDataTablePage(total, pageSize)` -> `{page, setPage, pageCount}`: the
  pager controls and a clamped page-state hook behind `DataTable`'s
  `pagination`. Client module.
- `DataTableSkeleton({rows?, columns?, header?, label?, className?})`,
  `StatTileSkeleton({card?, label?, className?})` and
  `ListSkeleton({rows?, media?, actions?, label?, className?})`: loading
  placeholders that show the shape of `DataTable` (5 x 4 by default),
  `StatTile` (`card` by default) and a list of `Item` rows (`media` draws a
  leading square, `actions` a trailing block). Use them instead of a spinner
  or hand-rolled `animate-pulse` divs: a spinner only goes inside the control
  that is busy, content that is loading shows its shape. Each is a
  `role="status"` `aria-busy="true"` region with an sr-only `label` (default
  "Loading"; pass a translated string); the blocks are `aria-hidden`. Line
  widths vary in fixed steps, so server and client render the same markup.
  The pulse stops under `prefers-reduced-motion` (it is `Skeleton`'s). The
  table uses a fixed layout, so it never overflows a 360px phone. To
  cross-fade into the loaded content, wrap them in `SkeletonReveal`. All
  three take `delayMs` (default 0, so existing kits are unchanged): the
  skeleton stays invisible, with its space reserved, for that long and then
  fades in, so a load under about 150ms never flashes one. Reduced motion
  keeps the delay and drops the fade to 1ms. No client code, so they render
  in a Server Component.
- `SkeletonReveal({loading, skeleton, children, className?})`: shows
  `skeleton` while `loading`, then the children in a wrapper that fades in
  from transparent (200ms, 1ms under reduced motion). No state, server-safe.
- Image and QR slots reserve their size before the picture loads: `Avatar`
  is a square `size-8` with a `bg-muted` placeholder, the `ImageUploader`
  preview box is sized by variant with a `bg-muted` fill, and the `MfaForm`
  and `VendorTelegramSection` QR images are fixed squares (`size-44`,
  `size-36`), so nothing shifts when the image arrives.
- `Faq({items, id?, eyebrow?, title?, className?})` — accordion FAQ on
  native `<details>`, so it works by touch, keyboard and screen reader.
  `items` is `{question, answer}[]` (nodes allowed); the content stays in
  the kit. Renders nothing for an empty list. Items use `rounded-lg`, so
  the kit's `--radius` token sets the corners. Answers animate their height
  where the browser supports `::details-content` and `interpolate-size`
  (others toggle instantly); reduced motion turns it off. Server-safe.
- `FaqRows({rows})` and `type FaqRow = {q, a}` — ruled native `<details>`
  rows (44px summary, `+` and `-` marker; the answer eases open where the
  browser supports `::details-content`, instantly elsewhere) for the three landing objections
  under a `Journey`. Use `Faq` for a carded accordion with an eyebrow and
  title; use `FaqRows` for plain ruled rows. Server-safe.
- `FaqPage({title, intro?, groups, closing?, jsonLd?, className?})`,
  `type FaqGroup = {id?, heading?, rows}` and `faqJsonLd(groups)` — the body
  of a kit's `/faq` page: an `h1`, optional intro, one `section` per group
  (with `id` and `scroll-mt-24` so anchors clear a sticky nav, `h2` when
  `heading` is set) of `FaqRows`, then a `closing` slot under a rule for the
  kit's own contact line. Groups with no rows are skipped. Unless
  `jsonLd={false}`, it adds schema.org `FAQPage` JSON-LD (`<` escaped as
  `<`); `faqJsonLd` returns the same object. Renders no nav, footer or
  `<main>`. Server-safe. Use `FaqRows` alone for a few objection rows on a
  landing; use `FaqPage` for the full page.

  ```tsx
  // app/faq/page.tsx
  import { FaqPage } from "@merqo/ui";

  export const metadata = { title: "FAQ" };

  export default function Page() {
    return (
      <FaqPage
        title="Questions"
        groups={[{ id: "orders", heading: "Orders", rows: [{ q: "...", a: "..." }] }]}
        closing={<p>Still stuck? Email us.</p>}
      />
    );
  }
  ```
- `Journey({title, id?, className?, children})` and
  `JourneyStep({label, heading, say, stage, extra?, stageRef?})` — the
  three-step landing layout: a section with a heading, then steps that pair
  copy with a product object (`stage`). Structure only; the kit's tokens
  drive the look and the kit supplies the objects. Server-safe.
  `PhoneFrame({label, size?, className?, children})` is a labelled
  (`role="group"`) phone-shaped frame for those objects, `size` `"large"`
  (default) or `"small"`, `rounded-3xl` unless `className` overrides it.
  `realistic` adds device hardware (bezel, camera island, side keys, status
  bar with `statusTime`, default `"9:41"`); `browserBar={{url}}` adds a
  Safari-style bottom bar with the URL as visible text and implies
  `realistic`. The hardware is `aria-hidden`; both props are plain data, so
  Server Components can render it: `<PhoneFrame label="Order" browserBar={{
  url: "qkit.merqo.io" }}>...</PhoneFrame>`.
  `TabletFrame({label, title?, topBarEnd?, className?, children})` is the
  matching bezelled tablet for a vendor board: labelled `role="group"`,
  optional top bar, `aria-hidden` camera dot, size it with `className`.
  `ClosingCall({heading, line, action, aside})` is the closing row under the
  steps. `PressButton` is a full-width 44px button with a hover darken, a
  pressed state that fires by touch (colour step plus a 0.98 scale that
  reduced motion drops), and `type="button"` by default. All server-safe.
- `useScrollPlay(ref, steps)` -> step `0..steps`, plus
  `usePrefersReducedMotion()`, `scrollProgress(rect, viewportHeight)` and
  `progressToStep(progress, steps)`. The step rises as the element scrolls
  into view and falls back on scroll up. Server render, no-JS and reduced
  motion return `steps` (the finished state). Pass the stage element to
  `useScrollPlay`, not the section: the band is measured on the element that
  shows the result. Client module.

  ```tsx
  "use client";
  const stageRef = useRef<HTMLDivElement>(null);
  const step = useScrollPlay(stageRef, 3);
  <Journey id="how" title="Three steps">
    <JourneyStep
      label="Step 1"
      heading="Scan"
      say="Point a phone."
      stageRef={stageRef}
      stage={<PhoneFrame label="Order">{/* step-driven product object */}</PhoneFrame>}
    />
  </Journey>;
  ```
- `DeviceStory`, `Cue`, `useWide`, `useFitScale`: the shell of a tappable
  "one story, two devices" landing demo. Client module. The kit keeps its
  screens, reducer and copy and passes them in; the shell owns layout only and
  imports no frame, so pass framed screens (`PhoneFrame`, `TabletFrame`) as
  `devices[].node`. Props: `id?` (section id, default `"story"`), `eyebrow`,
  `heading`, `intro?`; `steps: {n, tab, who, heading, body, try?}[]`; `step`
  (active step number); `devices: {id, label, lit, cued?, tabSubtitle?,
  tabFlash?, node}[]` (one or two; one device renders no tab list); `focus`
  (device id shown below 960px); `announcement` (the text of the one polite
  live region); `replay?: {label, visible, cued?}` (a hidden button keeps its
  space); `onStepSelect(step)`, `onScrollStep(step)`, `onFocusChange(id)`,
  `onReplay()`; optional `stepsLabel`, `tabsLabel`, `tryLabel`.
  Below 960px one device shows at a time behind a tab list (the hidden tab
  pulses when `cued`, and `tabFlash` colours its subtitle) and a row of 44px
  step buttons; both devices share one grid cell, bottom aligned, so switching
  tabs never changes the page height. From 960px the steps scroll beside a
  sticky device pair, an unlit device dims, and `onScrollStep` fires with the
  step whose top passed the viewport middle. After a tap changes the step,
  call `ref.current.followStep(step)` (the `ref` prop gives a
  `DeviceStoryHandle`): it scrolls that step to the middle without releasing
  the sticky pair and locks the scroll picker for a second. It does nothing
  below 960px and scrolls with `behavior: "auto"` under reduced motion; read
  `usePrefersReducedMotion()` in the kit to decide whether to call it at all
  and whether scroll should drive the step. `Cue({active, tone?, className?,
  children})` pulses a `ring-2` around the next tap target (`tone`
  `"primary"` default or `"foreground"`; reduced motion keeps the ring and
  drops the pulse). `useWide()` is true from 960px (false on the server).
  `useFitScale(hostRef, targetRef, wide, design?)` CSS-zooms the device pair
  to its column and, when wide, to the viewport height. Its default sizes
  assume a phone plus a tablet; a `design` override must be a stable reference
  (a module constant or memoised) because it is an effect dependency.

  ```tsx
  "use client";
  const ref = useRef<DeviceStoryHandle>(null);
  const [s, dispatch] = useReducer(storyReducer, INITIAL); // kit-owned
  const place = () => {
    dispatch({ type: "place" });
    ref.current?.followStep(2);
  };
  <DeviceStory
    ref={ref}
    eyebrow="One order, two screens"
    heading="What your customer sees. What you see."
    steps={STEPS}
    step={s.step}
    focus={s.focus}
    announcement={announce(s)}
    devices={[
      { id: "phone", label: "Customer's phone", lit: s.step !== 2,
        node: <PhoneFrame label="Customer's phone"><Menu onPlace={place} /></PhoneFrame> },
      { id: "board", label: "Your board", lit: s.step !== 1, cued: s.step === 2,
        node: <TabletFrame label="Your board"><Board state={s} /></TabletFrame> },
    ]}
    onStepSelect={(step) => dispatch({ type: "go", step })}
    onScrollStep={(step) => dispatch({ type: "scroll", step })}
    onFocusChange={(id) => dispatch({ type: "tab", id })}
  />;
  ```
- `readTourSeen(key, storage?)` and `writeTourSeen(key, storage?, now?)` —
  the tour-seen core. The kit passes the storage key; storage defaults to
  `window.localStorage`, and missing or blocked storage reads as unseen and
  never throws. Server-safe. Steps stay in the kit.
- `TourActions({index, total, onNext, onBack, onSkip, onFinish, labels?})` —
  back / next / skip controls for a tour step with a "x of y" line; the last
  step shows finish instead of next and drops skip. 44px buttons.
- `ProLock({label, href, onClick?, LinkComponent?, className?})` — inline
  lock pill that sends a vendor to the plan page from a gated feature. Tier
  names and copy come from `label`; `onClick` is the hook for logging which
  gate was clicked.
- `ProMark({label?, className?})` and `ProTeaserLine({children, href,
  linkLabel?, markLabel?, LinkComponent?, className?})` — the read-only
  Pro treatment. `ProMark` is a non-interactive lock plus "Pro" span;
  `ProTeaserLine` is one line of `ProMark`, what Pro adds (`children`) and a
  link to the plan page (default copy "Unlock with Pro"). Distinct from
  `ProLock`, which is a clickable pill that is itself the link. Server-safe.
- `Stepper({steps, current, "aria-label"?, className?})` — horizontal
  numbered progress list ("1. Type → 2. Basics"). `steps` is strings or
  `{label}`; `current` is 0-based and gets `aria-current="step"`. Server-safe.
- `StickyActionBar({children, className?})` — action row pinned to the bottom
  of the viewport on phones (safe-area aware), a plain row on lg+. Server-safe.
- `ChoiceTile({selected?, ...buttonProps})` — card-style option button for a
  small pick-one grid. `selected` maps to `aria-pressed`; `disabled`,
  `aria-label` and the rest pass through. Server-safe.
- `ToggleRow({id, label, description?, checked, onCheckedChange, disabled?,
  name?, value?, children?, className?})` — bordered setting row: switch,
  label and help text (wired with `aria-describedby`). `name` posts `value`
  (default "on") with a form only while checked, nothing when off; a form that needs an explicit "false" keeps its own hidden input. `children` render under the row,
  e.g. nested fields shown while on. Controlled.
- `ColorPicker({value, onChange, label, disabled?, className?})` — swatch
  button opening a hex picker and typed hex field (built on `react-colorful`,
  a dependency of this package). `disabled` disables both the swatch and the
  hex field. Has its own build entry (`dist/color-picker.js`).
- `CustomerTelegramConnect({deepLink, linkLabel, disclosure?, className?})`
  — order-page link that opens a Telegram bot. Minting the deep link is the
  kit's job; a null `deepLink` renders nothing so an upstream outage never
  breaks the page. Server-safe.
- `feedbackSchema` and `FeedbackInput` — zod schema for vendor feedback:
  `nps` (integer 0 to 10) and optional trimmed `message` (max 2000). Shared
  by PayKit, PrintKit, StockKit and merqo; QKit's wider schema (source,
  boothId, orderNumber, token, rating) stays local. Server-safe.
- `PageHeader` also takes `actions` (alias of `action`, which wins) and
  `back` as `{href, label}` for a plain back link with a 44px target.
- `EmptyState` also takes `primaryAction` and `secondaryAction`, rendered
  in order when `actions` is not set.
- `TierChip({tier, className?})` — plan badge for `AccountMenu`/`DashboardNav`
  `tierBadge`, labelled by `tierLabel(tier)`: muted for free, filled for any
  paid tier. The label is `text-xs` medium (no
  uppercase, mono or tracking) so it stays readable at small sizes.
- `AccountMenu` draws a rule only under the identity label, before Theme and
  before Sign out; the top extra link and "Switch products" no longer get a
  rule of their own, so no rule renders first, last or doubled. `StatTile` and
  `DeltaPill` text is `text-xs` minimum (the label is no longer uppercase).
- `AccountMenu` also takes `tier?: string`, rendered as a `TierChip` in the dropdown header
  (needs `vendor.subtitle`); `tierBadge` still works and wins when both are set. The trigger
  is an `AvatarIdentity`.
- `StatTile` takes `card?: boolean` for the `ElevatedCard` shell (`className` then styles the
  card). `StatCard` is deprecated: use `<StatTile card />`; it stays as an alias that adds `icon` and `featured`.
- `Avatar({name, avatarUrl?, className?})` — photo when `avatarUrl` is set, else initials in a tinted tile (also when the photo fails to load; a new `avatarUrl` is tried again).
  `initials(name)`: one word gives its first two letters, several give first and last initial, empty gives a bullet.
- `AvatarIdentity({name, avatarUrl?, label?, className?})` — avatar with the label (default `name`; `null` for none)
  on its right, hidden below `sm` and truncated. The side is fixed across kits; there is no prop to flip it.
- `AsyncSubmitButton({pending, pendingChildren?, className?, children})` — submit button with a spinner,
  `aria-busy` and disabled state while pending. Renders the shared `Button`, so it is 44px tall on coarse
  pointers (36px on a mouse) and shows the same focus ring. Also used inside `FeedbackSheet` and `HelpSheet`.
- `CopyButton({value, label?="Copy", copiedLabel?="Copied", onCopied?, onError?, variant?="outline", size?="sm", ...buttonProps})` —
  copies `value` with `navigator.clipboard.writeText`, swaps the icon to a check and shows `copiedLabel` for 2s, and
  announces it through a polite live region. On failure (or no clipboard) it calls `onError` and shows no copied state.
  It never toasts; the caller decides. Built on `Button`, so it keeps the 44px touch target on coarse pointers.
- `LiveRegion({message, politeness?="polite", announceKey?})` — an sr-only `aria-live` + `aria-atomic` element
  (`role="status"`, or `role="alert"` when `politeness="assertive"`). An empty `message` renders it empty but mounted,
  so later messages announce. Change `announceKey` to announce an identical message again. `CopyButton` and
  `DeviceStory` use it. Visible on-screen status regions in kits keep their own `aria-live` markup; this is for
  sr-only announcements.
  ```tsx
  <LiveRegion message={saved ? "Settings saved" : ""} announceKey={saveCount} />
  ```
- `downloadBlob(blob, filename)` — plain helper (no `"use client"`, browser only): creates an object URL, clicks a
  temporary anchor and revokes the URL after 1s. Import it from `@merqo/ui`; there is no `@merqo/ui/download` subpath. 
- `csvCell(value)` / `toCsv(rows, {eol?="\r\n"})` — CSV escaping: cells with comma, quote or CR/LF are quoted with inner quotes doubled; null/undefined become empty. Strings starting with `= + - @` TAB or CR get a leading `'` (spreadsheet formula injection); numbers are never prefixed, so `-5` stays `-5`.
- `downloadCsv(filename, rows | csvString)` — `toCsv` plus a UTF-8 BOM (Excel reads non-ASCII), saved through `downloadBlob`.
- `useMediaQuery(query)` — `matchMedia` as a boolean via `useSyncExternalStore`; `false` on the server and first hydration render.
- `readStored<T>(key, parse?, storage?)`, `writeStored(key, value, storage?)`, `removeStored(key, storage?)` — JSON over `localStorage` (pass `sessionStorage` to switch). Every access is guarded: blocked storage returns `null` / `false`, never throws. `parse` receives the decoded value and returns `T` or `null` to reject it.
- `DownloadButton({label?="Download", pendingLabel?, onDownload, onError?, variant?="outline", size?="sm", ...buttonProps})` —
  runs `onDownload` (sync or async), stays disabled with `aria-busy` and a spinner until it settles, and passes a
  rejection to `onError`.
- `FORM_LABEL_CLASS` — sentence-case field label classes (`text-sm font-medium text-muted-foreground`). `FORM_ERROR_CLASS` —
  the `text-sm font-medium text-destructive` classes `FormError` renders, for
  error text a kit lays out itself. `FormError({message, id?, className?})` — inline
  `role="alert"` error in `text-destructive`; renders nothing when `message` is empty.
- `ElevatedCard({as?, className, children})` — the polished lifted-shadow
  card shell (`rounded-2xl` and `shadow-sm`, both standard utilities, so no
  literal radius or shadow value ships) used across profile/dashboard/setup pages, deliberately not
  QKit's own scalloped `Ticket` theme (that stays local to QKit). `as`
  picks `div`/`section`/`li`. Promoted 2026-09-16, same "found
  byte-identical in half the kits" basis as `BackButton`.
- `SOCIAL_LINK_FIELDS` / `SocialLinks` (from `./social-icons`) — the
  vendor social-link field list (website/instagram/facebook/tiktok) with
  real brand marks and official colors for Instagram and Facebook
  (`@icons-pack/react-simple-icons`, `color="default"`); `website` (a generic
  `lucide-react` globe) and TikTok (near-black, so it stays legible in dark
  mode) render in `currentColor` instead. `SocialLinksRow({links,
  className?})` is the customer-facing icon row: one round, 44px touch-size
  link chip per set link (new tab, `rel="noopener noreferrer"`, `aria-label`
  from the field label), `null` when none are set. Semantic classes only
  (`border-border bg-background text-foreground`), no `"use client"`, so it
  renders in a Server Component. `SocialLinksFields({value, onChange,
idPrefix})` is the ready-made form-field group built on it (labeled
  inputs, `idPrefix` namespaces each field's `id` when a page renders more
  than one instance). Promoted 2026-09-16 — same field list and form was
  independently duplicated in all 4 kits.
- `MoneyInput({cents, onCommit, ...inputProps})` / `useMoneyField(cents,
onCommit)` — a controlled dollar-amount `<Input>`. Reformats to the
  canonical 2-decimal string only on blur (or on an external `cents`
  change while unfocused), not on every keystroke — reformatting live
  resets the caret to the end after each key, so typing "6.50"
  left-to-right would otherwise land as "6.01". `MoneyInput` wraps the hook
  as its own component so it's always called at a real component's top
  level, safe to render from inside a `.map()`. Promoted 2026-09-16 from
  QKit, the only kit that had it — LoopKit's own dollar-amount field
  (`reward_cost_cents`) hand-rolled a plain `<Input>` with manual
  cents↔dollars conversion instead.
- `qrSvg(text)` (from `./qr`) — renders `text` as an inline SVG markup
  string via the `qrcode` package, for a caller to embed with
  `dangerouslySetInnerHTML` (a Telegram deep link, a shop-join QR).
  Promoted 2026-09-16 — merqo's own copy of this exact function already
  documented itself as "same shape/library as LoopKit's ... own qrSvg
  helper"; this closes that gap instead of leaving a 3rd copy to drift.
  Unrelated to `react-qr-code` (QKit's booth-QR-poster, PayKit's booking-QR
  view) — a heavier React-component wrapper for a different use case
  (rendering a full poster page vs. embedding inline SVG), not yet unified.
- `Footer({wordmark, tagline, kitName, layout?})` — the public-page footer shell
  (`layout="compact"` makes it one ~64px row that wraps to two short rows on
  a phone, links still 44px; it drops the `pb-20` BackToTop clearance, and
  `reserveBackToTop` below re-adds a compact equivalent):
  wordmark slot, tagline, "© {year} {kitName} · a merqo kit" (the Singapore
  year when rendered, so a statically built page keeps its build year), About link,
  `LegalFooterLinks`, vendor sign-in link, in that fixed order. `wordmark`
  is an already-linked element (own href/anchor behavior — e.g. a
  same-page hash jump needs a native `<a>`, not a router `Link`), same
  slot contract as `LandingNav`'s own `wordmark` prop. The About/sign-in
  links render as plain `<a>` (not a `LinkComponent` prop) — a footer link
  is low-frequency enough that a full page load is an acceptable,
  deliberate simplification, matching the `LegalFooterLinks` it's
  composed with. Promoted 2026-09-16 after 3 of 4 kits' footers were found
  structurally identical (same layout order, differing only in
  wordmark/tagline/kit-name) — see the design-critique sweep's footer-
  parity work, which made them look identical without ever actually
  sharing the component.

`Footer` also takes two optional props for the two consumers whose footer
was otherwise identical: `showSignIn?: boolean` (default `true`) hides the
vendor sign-in link, for StockKit, which renders the same footer inside its
authenticated dashboard; and `copyright?: ReactNode` replaces the whole
copyright line, for merqo, which is the hub rather than a kit and so should
not say "a merqo kit". `signInLabel?: ReactNode` (default
`"Vendor sign in →"`) overrides that link's copy, again for merqo, where
"Vendor sign in" reads oddly on the hub's own landing page.
`faqHref?: string` is opt-in and off by default: when set, a "FAQ" link to
that URL renders right after About (same plain `<a>` and touch sizing). Kits
with a `/faq` page pass `faqHref="/faq"`; PrintKit has none, and every kit
renders this footer on public pages and inside dashboards, so it stays off
unless asked for.
`reserveBackToTop?: boolean` (default `false`) keeps room below the links for
the fixed `BackToTop` button (`pb-20` by default; `max-sm:pb-14 sm:pr-20` for
the compact layout). Pages that render `BackToTop` must pass it; without it
the footer uses small symmetric padding, so pages with no button show no empty
band under the links on a phone.

Under `sm` the footer is three centred rows (wordmark and tagline; About,
Terms, Privacy and sign-in as one wrapping row; copyright), done with CSS
`order` and wrapper groups that are `display: contents` from `sm` up, so the
single-row desktop layout and DOM order are unchanged. Every footer link
has a 44px minimum touch height at every width and a visible keyboard focus
ring. The footer ends with 80px of bottom padding so the fixed `BackToTop`
button never sits over a link when the page is scrolled to the end.

- `BackToTop` — fixed bottom-right back-to-top button for a long landing
  page. Appears past ~600px of scroll, scrolls smoothly unless the visitor
  prefers reduced motion. It fades in with no slide and has a pressed state. Promoted 2026-09-19; was byte-identical in QKit,
  PayKit, LoopKit and merqo, and differed only in comments in StockKit.
- `GoogleMark` — Google's "G" mark for the Google OAuth button on every
  kit's login page. Promoted 2026-09-19; was identical in all five.
- `safeRedirectPath(next, fallback)` — open-redirect guard. Accepts only a
  same-origin relative path, rejecting `//`, `/\` and embedded control
  characters. Plain function, no React. Promoted 2026-09-19.
- `resizeToWebp(file, maxDim, quality?)` — client-side resize + WebP
  re-encode before upload, returning `{ blob, ext, type }` and falling back
  to the original file if the browser cannot decode or encode it. Where a
  browser cannot encode WebP it re-encodes as JPEG instead (v0.31.3): per
  the canvas spec an unsupported `toBlob` type silently yields a PNG, which
  earlier versions mislabelled as `image/webp` and which is several times
  larger than a JPEG of the same photo. `type`/`ext` always describe the
  bytes actually produced. Applies
  EXIF orientation so portrait phone photos are not sideways. Browser-only
  (Canvas). Promoted 2026-09-19. Each kit keeps its own upload adapter (the
  Storage bucket and path are kit-specific); only the resize step is shared.

- `storagePathFromPublicUrl(url, bucket)` — maps a Supabase Storage public
  URL back to its object path in `bucket`, so a caller can delete an image
  it is replacing. Returns `null` for anything that is not a public URL in
  that exact bucket, most importantly an OAuth provider's avatar (a Google
  profile picture lands in the same `avatar_url` field), which must never be
  treated as ours to delete. Plain function, no React. Added v0.31.4.

- `removeStorageObjects(client, bucket, paths, {label?})`,
  `removeImagesByUrl(client, bucket, urls, {ownerFolder, label?})`,
  `replacedImageTarget({buckets, before, after, ownerFolder})` and
  `removeReplacedImage(client, {buckets, before, after, ownerFolder, label?})`:
  best-effort storage cleanup built on `storagePathFromPublicUrl`. They never
  throw and log failures. `ownerFolder` is required: pass the vendor id (essential
  when the client is service role, since no storage policy bounds it), or
  `null` only when the caller already scoped the URLs. `removeStorageObjects`
  takes raw paths and applies no ownership check. `client` is any
  object with `storage.from(bucket).remove(paths)`.

  ```ts
  await removeReplacedImage(supabase, {
    buckets: ["vendor-images", "booth-images"],
    before: previousQrUrl,
    after: savedQrUrl,
    ownerFolder: vendorId,
    label: "QR image cleanup",
  });
  ```

- `commitPendingImages(values)`, `isPendingImage(url)`,
  `PendingImageUploadError` — the save side of `ImageUploader`'s
  `deferUpload` mode. With `deferUpload`, picking an image resizes it and
  hands `onChange` a local `blob:` preview URL; nothing reaches storage.
  On submit, the form passes its image values to `commitPendingImages`,
  which uploads each pending one (to a fresh random path every call) and
  returns `{ urls, uploaded }`: the values in order with previews swapped
  for public URLs, plus the URLs it uploaded. Validate and save with
  `urls`; if the save fails, delete `uploaded` and keep the previews in
  state so a retry uploads again. If an upload itself fails it throws
  `PendingImageUploadError`, whose `uploaded` lists what did upload. Use
  `deferUpload` on every form with a Save button, so a vendor who picks an
  image and walks away leaves no orphan in storage; leave it off where
  picking is the save (profile icons). Added v0.32.0.

- `DataCollectionNotice` — one muted line for a customer-facing form that
  asks for a phone number and name: "We use your phone number and name to
  {purpose}. See our Privacy Policy." `purpose` is a short verb phrase
  (required). `phoneOptional` (default `false`, added v0.34.0) is for a form
  whose phone field can be left blank: the line then reads "We use your
  name, and your phone number if you give one, to {purpose}." `basePath`
  (default `"/legal"`) and `className` work as on
  `TermsAcceptanceCheckbox`. Render it next to the fields, before the
  submit button. Display only: it records nothing, which is enough for
  Singapore PDPA's Notification Obligation on the core service. It is not
  consent to marketing; any SMS, voice or fax marketing needs express
  consent and a Do Not Call Registry check first. Added v0.33.0.

  **Wiring.** Put it on every customer-facing form that collects a phone
  number or name from someone who is not signed in as a vendor: an order or
  checkout form, a booking or inquiry form, a waitlist or notify-me form. Vendor
  and admin forms do not need it, because the vendor accepted the terms at
  sign-up. Place it inside the form, directly above the submit button and
  below the last personal-data field, so the customer reads it at the moment
  they type. Keep `purpose` to one short phrase that says what the data is
  for, such as `process your order`, and set `phoneOptional` whenever the
  phone field can be left empty. Where the form also needs consent to the
  terms, show `TermsAcceptanceCheckbox` as well; the notice never replaces it.

  ```tsx
  import { DataCollectionNotice } from "@merqo/ui";

  <form action={placeOrder}>
    <Input name="name" autoComplete="name" required />
    <Input name="phone" type="tel" autoComplete="tel" />
    <DataCollectionNotice purpose="process your order" phoneOptional />
    <Button type="submit">Place order</Button>
  </form>
  ```

These are the first exports that are not React components. Since
v0.31.0 the package no longer applies a package-wide `"use client"` banner,
so a plain function like `safeRedirectPath` is a real value in a Server
Component rather than an opaque client-reference stub.

### Sign-in and admin chrome

These four are presentational: none imports Supabase or any auth library.
The kit passes async callbacks that return an error message (or nothing on
success) or throw. A thrown Next.js redirect, or a callback that ends with
`await navigatingAway()`, keeps the form pending with no error shown.

Security duties that stay with the kit:

- **Map errors.** Without `mapError` the forms never render a returned
  string or a thrown error's `code` or `message`, only a generic line such as
  "Could not sign in. Try again." Provider text can reveal whether an account
  exists, so the kit decides which codes get friendly copy.
- **Validate redirects.** The forms never navigate. The kit's callbacks do,
  so a `next` or `redirect` value from the URL must go through
  `safeRedirectPath` (or an equivalent same-origin check) before it reaches
  `router.push` or an OAuth `redirectTo`.
- **Render QR codes safely.** `MfaForm` shows the QR image only when
  `qr` starts with `data:image/`; anything else leaves just the manual key.

- `AuthShell({wordmark?, tagline?, align?, title, subtitle?, children, footer?,
  signature?, decoration?, className?})` -
  centred card with a wordmark slot above, an `h1` title, optional subtitle
  and a footer slot (legal links) under the card. `tagline` renders under the
  wordmark; `align` (`"start"` default, or `"center"`) aligns the title and
  subtitle inside the card. `decoration` is a layer behind the card (see
  [Festive decorations](#festive-decorations)). Server-renderable.
- `LoginForm({onPasswordSignIn, onPasswordSignUp?, onGoogleSignIn?,
  showGoogle?, defaultMode?, onModeChange?, forgotPasswordHref?,
  onForgotPassword?, LinkComponent?, mapError?, mapErrorObject?,
  connectErrorMessage?, emailRequiredMessage?, onNotice?, noticeDisplay?,
  emailPlaceholder?, passwordPlaceholder?, modeTogglePrompt?, defaultEmail?,
  confirmEmailTitle?, confirmEmailBody?, initialError?})` - email and
  password with correct `autocomplete` (`current-password` or
  `new-password`), `name` attributes, and `aria-invalid` /
  `aria-describedby` tied to the error. Typing clears the error, and
  overlapping taps run a callback once. A failed attempt shakes the
  fields briefly (not for a notice; skipped under reduced motion). The
  Google button needs
  `onGoogleSignIn` and `showGoogle` (default true). The "Create an account"
  toggle shows only with `onPasswordSignUp`; `onModeChange` lets the kit
  update the `AuthShell` title or `?mode=signup`. A callback may return
  `{notice}` instead of an error to show a status message such as "Check
  your email" (sign-up confirmation, reset link sent).
  `forgotPasswordHref` renders a link (pass `next/link`'s `Link` as
  `LinkComponent`); `onForgotPassword(email)` renders a button instead and
  asks for an email first. `mapError(raw, context)` turns a returned string,
  or a thrown error's `code` (else `message`), into vendor copy; context is
  `"signin" | "signup" | "oauth" | "reset"`. Controls are 44px or taller and
  the whole form works by touch. Every prop below is optional; without them
  the form renders and behaves as before, except that forgot password with
  an empty email now also moves focus to the email field.
  - `onPasswordSignUp` may return `{confirmEmail: address}`. The form is then
    replaced by a panel with an `h2` (`confirmEmailTitle`, default "Check your
    email"), a body (`confirmEmailBody(email)`, default a sentence naming the
    address) and a 44px "Back to sign in" button. The button returns to the
    form in sign-in mode, refilled with the typed email, and calls
    `onModeChange("signin")`. Focus moves to the panel heading when it
    appears (the submit button it replaces is gone) and to the password field
    after "Back to sign in". A non-string or empty `confirmEmail` is ignored,
    and `confirmEmail` from any callback other than `onPasswordSignUp` is too.
  - If `mapError` or `mapErrorObject` returns an empty string, the
    per-context fallback line is shown instead, so a failure is never silent.
  - Any callback may return `{error: unknown}`, such as a provider error
    object. `mapErrorObject(error, context)` turns it into copy; it is a
    separate prop so existing `mapError(raw: string, ctx)` mappers keep their
    type. Without `mapErrorObject` the per-context fallback line is shown and
    nothing from the object is rendered. `mapError` never sees an object.
  - `connectErrorMessage` replaces the fallback line when a callback throws a
    value with no string `code` and no non-empty string `message` (a bare
    object or a number). Throws that carry either still use `mapError` or the
    fallback, and a thrown `null` or `undefined` shows nothing, as before.
  - `emailRequiredMessage` replaces "Enter your email first.".
  - `onNotice(notice)` is called with a returned `{notice}`. The inline
    status line stays unless `noticeDisplay="none"`, for kits that show the
    text as a toast instead.
  - `emailPlaceholder`, `passwordPlaceholder`, `defaultEmail` (initial email)
    and `modeTogglePrompt={{signin, signup}}` (replaces "New here?" and
    "Already have an account?").
  - `signUpFields` is a node rendered above the email field in sign-up mode
    only, never in sign-in: `signUpFields={<Input name="businessName" aria-label="Business name" />}`.
    Give inputs a `name` to read them from the form data.
  - `passwordLabelSlot` is a node, or `(mode) => node`, rendered right beside
    the "Password" label (a sibling of it, so tapping does not focus the
    input). The forgot-password link stays right-aligned. Absent or empty, the
    row is unchanged. A button in the slot needs `type="button"`:
    `passwordLabelSlot={(mode) => mode === "signup" ? <RequirementsHint /> : null}`
- `AuthConfirmForm({tokenHash, type, next?, action?, title?, body?,
  buttonLabel?, className?})` and `AuthConfirmInvalid({loginHref?, title?, body?,
  loginLabel?, className?})` - the landing step for an emailed auth link. A
  plain `<form method="post">` (works without JavaScript) with hidden
  `token_hash`, `type` and `next` inputs and one button; `action` defaults to
  `/auth/confirm/verify`. The token is never rendered as text. Copy follows
  `type`: "Reset your password" / Continue, "Confirm your email", "Accept your
  invite", "Sign in", "Confirm your new email". `AuthConfirmInvalid` is the
  "This link is invalid or has expired." state with a link back to sign in.
  Wrap either in the kit's `AuthShell`. See `@merqo/ui/auth` below.
- `ResetPasswordForm({onSubmit, state?, onRetry?, mapError?, mapErrorObject?,
  errorFallback?, minLength?, maxLength?, tooShortMessage?, tooLongMessage?,
  mismatchMessage?, title?, subtitle?, passwordLabel?, confirmLabel?,
  submitLabel?, pendingLabel?, checkingLabel?, expiredTitle?, expiredBody?,
  failedTitle?, failedBody?, signInHref?, signInLabel?, LinkComponent?,
  passwordLabelSlot?,
  className?})` - the "set a new password" form shown after the emailed
  recovery link. It renders no card or page shell; wrap it in `AuthShell` or
  the kit's own card. Only `onSubmit` is required.
  `passwordLabelSlot` renders beside the "New password" label only (a sibling
  of the `<Label>`, never inside it); pass `<PasswordRequirementsHint />`.
  - `onSubmit(password)` runs after validation and may return nothing, a
    string (error copy), or `{error: unknown}`, sync or async, or throw. The
    form never navigates or toasts: the kit does that inside `onSubmit`. A
    returned string goes through `mapError(raw)`; without `mapError` it is
    never shown (a kit returning final copy passes `mapError={(m) => m}`).
    `{error}` goes through `mapErrorObject(error)`. A thrown error goes
    through `mapError` with its `code` (else `message`). An empty mapping, a
    missing mapper, or a mapper that throws shows `errorFallback` (default
    "Could not update your password. Try again."), so raw provider text is
    never rendered and a bad mapper cannot unmount the form. The button is disabled and shows
    `pendingLabel` ("Updating…") while pending, overlapping taps run
    `onSubmit` once, and it re-enables after a normal resolve.
  - `state` is `"checking" | "ready" | "expired" | "failed"` (default
    `"ready"`) and is controlled by the kit. `checking` shows a polite status
    line (`checkingLabel`). `expired` and `failed` show a heading that takes
    focus, a body (`expiredTitle`, `expiredBody`, `failedTitle`,
    `failedBody`) and the back-to-sign-in link. `failed` also shows a "Try
    again" button, only when `onRetry` is given.
  - Validation runs on submit, before `onSubmit`: `minLength` (default 8),
    optional `maxLength`, and a match check. The message appears under the
    offending field with `aria-invalid` and `aria-describedby`, and focus
    moves to that field. Typing clears it. Messages are `tooShortMessage`
    (default "Use at least N characters."), `tooLongMessage` (default "Use at
    most N characters.") and `mismatchMessage` ("Passwords do not match.").
  - `title` and `subtitle` render above the fields only when given.
    `signInHref` renders a "Back to sign in" link (`signInLabel`) in every
    state; pass `next/link`'s `Link` as `LinkComponent`. Controls are 44px or
    taller and the form works by touch.
- `authErrorMessage(error, context, options?)` - maps a Supabase-style auth
  error to friendly copy and never returns raw provider text or an empty
  string. It is a plain function with no client boundary, so a server action
  can call it. `context` is `"signin" | "signup" | "oauth" | "reset" |
  "update"` (`reset` is sending the link, `update` is setting the new
  password); the first four match `LoginForm`'s context, so
  `mapErrorObject={(e, ctx) => authErrorMessage(e, ctx)}` type-checks.
  `authErrorKind(error)` returns the matched `AuthErrorKind`
  (`invalid_credentials`, `email_not_confirmed`, `email_exists`,
  `weak_password`, `same_password`, `rate_limited`, `mfa_code`, `network`) or
  `null`; it checks `code`, then `status`, then `name`, then the message. An
  unmatched error gets `options.fallback`, else the per-context line in
  `AUTH_ERROR_FALLBACKS`. `options.overrides` replaces the copy per kind, and
  an empty override is ignored. `AUTH_ERROR_MESSAGES` and
  `AUTH_ERROR_FALLBACKS` are frozen and exported for reading.
  - A `weak_password` error gets specific copy from `weakPasswordMessage`
    (length, missing character classes, breached password) unless
    `overrides.weak_password` is set. `weakPasswordMessage({reasons?, message?})`
    and `errorReasons(error)` are exported and server-safe. The numbers come
    from the server message; unknown reasons fall back to a generic line.
  - The default `email_exists` copy tells the user an account exists. A kit
    that wants a neutral line should override it, for example
    `{overrides: {email_exists: "Check your email to continue."}}`.
- `MfaForm({hasFactor, onEnrol?, onVerify, onCancel?, cancelLabel?,
  enrolIntro?, mapError?})` - six-digit code (`inputMode="numeric"`,
  `pattern="[0-9]*"`, `autocomplete="one-time-code"`). Typed or pasted text
  is reduced to its first six digits, so "123 456" and "123-456" work. With
  `hasFactor` false it first shows "Set up authenticator"; `onEnrol` returns
  `{qr, secret, factorId?}` or an error string, and `factorId` is handed back
  as `onVerify(code, {factorId})`. `onCancel` adds a secondary button
  (default label "Sign out"). Returned strings from all three callbacks go
  through `mapError(raw)` like thrown errors. Covers the QKit, LoopKit and
  merqo form and the PayKit and StockKit variants, which differ only in
  radius and error copy. A failed attempt, including a code that is too
  short, shakes the code field briefly; skipped under reduced motion.
- `AdminShell({wordmark, tabs, pathname, actions?, badge?, backHref?,
  backLabel?, LinkComponent?, hubHref?, hubLabel?, account?, children?})` - header with the wordmark and a
  badge (default "Admin"), then a tab bar that scrolls sideways on phones.
  A fade and arrow mark the side with tabs off-screen, and the active tab is
  scrolled into view on load and when `pathname` changes (without animation
  under reduced motion).
  The active tab is the longest `href` that is a prefix of `pathname`, so an
  Overview tab at `/admin` is not active on `/admin/vendors`. `backHref` adds
  a leading back link (StockKit). Pass `next/link`'s `Link` as
  `LinkComponent`. It needs no client boundary, so a server layout can render
  it. It does not render `DashboardNav`, which needs an account menu the admin
  header does not have; put sign-out and the like in `actions`. The header row,
  the tabs and the page templates share one 96rem cap and the same side
  padding, so their left edges line up.
  `tabs` takes `adminTabs(manifest)` as it is. `hubHref` adds a link to the
  Merqo staff portal (`hubLabel`, default "Merqo admin"; a plain `<a>`, since it
  usually leaves the app). `account` is always last in the header, after
  `actions`; give your control a 44px touch target. With either of these the
  header wraps to a second line on a narrow phone instead of overflowing.
- `AdminActionDialog({capability, onAction, confirmPhrase?, triggerLabel?,
  triggerAriaLabel?, triggerVariant?, title?, description?, consequence?, confirmLabel?,
  cancelLabel?, pendingLabel?, undo?, errorMessage?, disabled?, className?})` -
  the button for one staff action. `capability` is a manifest entry
  (`{label, risk}`); `ADMIN_RISK_POLICY` picks the gates:

  | Risk | What a press does |
  |---|---|
  | `low` | runs at once |
  | `medium` | asks to confirm |
  | `high` | asks to confirm and needs a reason |
  | `severe` | needs a reason and the typed `confirmPhrase`, styled destructive |

  `onAction({reason})` returns an `ActionResult` (what a `createAdminAction`
  server action returns) or nothing. `{success: false, error}` and thrown errors
  are failures: the dialog stays open, shows the message and keeps the reason
  for a retry. A Next.js redirect keeps it busy. `reason` is trimmed, at most
  `ADMIN_REASON_MAX` characters, `undefined` below `high`, and empty on each
  open. `confirmPhrase` is required by type when the risk is `"severe"` or not
  narrowed to one level, and not accepted otherwise; a severe action given a
  blank phrase shows an error and cannot run. `undo={{message, onUndo, label?}}`
  applies to `low` only: after success it shows `undoToast`, and a failed undo
  is reported with `toast.error`, so the kit needs a sonner `Toaster`. No
  success toast is shown otherwise. `disabled` blocks the trigger and, if the
  dialog is already open, Confirm, with a line saying the action is no longer
  available. On a closed dialog it only disables the trigger, so say why beside
  it. Pass `triggerAriaLabel` when the trigger text alone does not say what it
  acts on, such as one "Remove" button per row. It should contain the visible
  text ("Remove Mei from the team"), so voice control still works. It is a
  client component; give it a server action from your own client component:

  ```tsx
  "use client";
  <AdminActionDialog
    capability={admin.capabilities["loopkit.card.remove"]}
    confirmPhrase={vendor.name}
    onAction={({ reason }) => removeCard(cardId, reason ?? "")}
  />
  ```

Wiring example in a Next.js kit:

```tsx
// app/login/page.tsx (client component)
<AuthShell wordmark={<Wordmark />} title="Welcome back" footer={<LegalFooterLinks />}>
  <LoginForm
    onPasswordSignIn={async (c) => {
      const { error } = await supabase.auth.signInWithPassword(c);
      if (error) return friendlyAuthError(error, "signin");
      router.push("/dashboard");
      router.refresh();
      await navigatingAway();
    }}
    onPasswordSignUp={async (c) => {
      const { data, error } = await supabase.auth.signUp(c);
      if (error) return { error }; // mapped by mapErrorObject, never rendered raw
      if (!data.session) return { confirmEmail: c.email };
      router.push("/dashboard");
      await navigatingAway();
    }}
    mapErrorObject={(error, context) => friendlyAuthError(error, context)}
    onForgotPassword={async (email) => {
      await requestReset(email);
      return { notice: "Reset link sent." };
    }}
    onNotice={(text) => toast(text)}
    noticeDisplay="none"
    onGoogleSignIn={signInWithGoogle}
  />
</AuthShell>

// app/admin/layout.tsx (client wrapper)
<AdminShell
  wordmark={<Wordmark />}
  tabs={[{ href: "/admin", label: "Overview" }, { href: "/admin/vendors", label: "Vendors" }]}
  pathname={usePathname()}
  LinkComponent={Link}
  actions={<SignOutButton />}
>
  {children}
</AdminShell>
```

Reset password page with the shared error mapper:

```tsx
// app/reset-password/page.tsx (client component)
<AuthShell wordmark={<Wordmark />} title="Set a new password">
  <ResetPasswordForm
    state={state} // "checking" | "ready" | "expired" | "failed", from your session check
    onRetry={recheckSession}
    signInHref="/login"
    LinkComponent={Link}
    onSubmit={async (password) => {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) return { error };
      toast("Password updated.");
      router.push("/dashboard");
      await navigatingAway();
    }}
    mapErrorObject={(error) => authErrorMessage(error, "update")}
  />
</AuthShell>

// LoginForm, with a neutral duplicate-account line
<LoginForm
  onPasswordSignIn={signIn}
  mapErrorObject={(e, ctx) =>
    authErrorMessage(e, ctx, { overrides: { email_exists: "Check your email to continue." } })
  }
/>
```

## Festive decorations

Automatic decoration for Chinese New Year, Hari Raya Puasa, National Day, Deepavali and Christmas. The date in Singapore picks the festival, so no component takes a festival prop, and nothing renders outside a run. A kit that mounts none of them has decorations off.

All of them are `aria-hidden`, ignore pointer events and are left out of print. Every component takes an optional `now`, an ISO string from the server: with it the decoration is in the server HTML, without it the server renders nothing and a static page stays static. After hydration the device clock decides, and is read again when a tab becomes visible.

Do not mount them on customer order or payment pages, admin pages or anything printed.

### Dashboard

```tsx
import { DashboardNav, FestiveBackdrop, FestiveMotif, FestiveStrip } from "@merqo/ui";

<div className="flex min-h-screen flex-col">
  <DashboardNav
    {...navProps}
    festiveSwitch
    wordmark={
      <span className="relative">
        QKit
        <FestiveMotif now={now} />
      </span>
    }
  />
  <FestiveStrip now={now} />
  <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 py-7">
    {children}
    <FestiveBackdrop now={now} />
  </main>
</div>;
```

`now` is `new Date().toISOString()` from a dynamically rendered server layout; leave it out on a static one.

- `FestiveStrip` goes between the nav and `main`. It is 38px tall (31px below `sm`) with a negative bottom margin that overlaps `main`'s top padding, so `main` needs `py-7` or `py-8`. It has no `z-index`, so it scrolls away under the sticky header.
- `FestiveBackdrop` is the last child of `main`, and `main` must be `flex flex-1 flex-col` inside a `min-h-screen flex flex-col` root. Below the content it takes only the room left over, reaching both page edges and into `main`'s `px-5` and bottom padding.
- Where a side margin (page edge to content column) is 60px or more, `FestiveBackdrop` also runs the pattern down that margin from the top of `main` to its bottom, fading out before it reaches the content. Each side is decided on its own, and phones and small tablets get none. So on a page taller than the screen it shows only in wide margins. It adds no scroll.
- `FestiveBackdrop` puts `className` on the element that holds every part, and measures against its parent, `main`. The side parts reach far above that element, up to the top of `main`, so a clip passed through `className` must reach that far too, however long the page is. A limit in viewport units, such as `100vmax`, cuts them off with a hard edge on a long page.
- Making `main` a flex column changes two things for its other children: margins no longer collapse, and a child centred with `mx-auto` needs `w-full` to keep its width. Do not put `gap-*` on `main`; wrap the content in one `div` if it needs spacing.
- `FestiveMotif` hangs 26px past a `relative` wordmark without moving anything. `DashboardNav` then moves its inline links 20px further along, so they stay clear of it; out of season they sit where they always did.

### Login

```tsx
import { AuthShell, FestiveLoginDecoration, FestiveMotif } from "@merqo/ui";

<AuthShell
  title="Sign in"
  wordmark={
    <span className="relative">
      QKit
      <FestiveMotif now={now} />
    </span>
  }
  signature={<FestiveMotif now={now} placement="corner" />}
  decoration={<FestiveLoginDecoration now={now} />}
>
  {form}
</AuthShell>;
```

`FestiveLoginDecoration` is the strip across the top of the page with the pattern behind the card. While it shows, `AuthShell` pads its content clear of the strip and keeps the pattern from running behind the wordmark and tagline, with a soft-edged `bg-background` area. A page background that is not flat there would show that area. A `signature` that renders nothing leaves the card laid out as if there were none. A kit that already has its own `signature` keeps it and skips the corner motif.

### Entrance

The strip drops in and its hanging items swing once, at most once a day per device (`localStorage` `merqo:festive-entrance`). Nothing moves under `prefers-reduced-motion` or without `element.animate`, and the flag never moves on its own.

### Look and the account menu row

Each person picks one of three looks per device:

| Look | Background pattern | Strip, ornament and flags |
|---|---|---|
| Subtle (default) | tones of the page background: darker than it in light mode, lighter in dark mode | full colour |
| Colour | the artwork's own colours, slightly faded | full colour |
| Off | hidden | hidden |

Subtle mixes `--foreground` into `--background` with `color-mix(in oklab, ...)`, darker artwork taking more, so both variables must hold complete colours.

`festiveSwitch` on `AccountMenu` (or `DashboardNav`) adds a "Festive decorations" row with Subtle, Colour and Off to Preferences. It shows only while a run is on, including when the choice is Off. The choice is saved on the device (`localStorage` `merqo:festive-look`) and every mounted festive component follows it at once, in this tab and others. Nothing stored, or anything unrecognised, is Subtle. A kit that does not set the prop gives its vendors no choice, so they see Subtle.

The server cannot read the choice: with `now` set, the server HTML and first paint are Subtle, and a device set to Colour or Off changes at hydration.

### `useFestival` and `festivalOn`

`useFestival(now?)` returns the running `Festival` or `null` (also `null` when the vendor chose Off), for a kit's own client components. `festivalOn(instant)` is the pure date lookup, safe in a Server Component; it does not know the vendor's choice. The Singapore flag is shown only from 1 July to 30 September, and both the run dates and the components enforce that.

## App chrome (error pages, icons, metadata, providers, legal pages)

Everything a kit's `app/` folder repeats: the error and 404 pages, favicon,
root metadata, theme and toast providers, the wordmark frame and the legal
pages. The package ships no colours or fonts; each kit passes its own text,
colour classes and colour values. Links use a `LinkComponent` prop (pass
`next/link`'s `Link`) so the package never imports a router.

- `ErrorPage({error, reset, wordmark?, eyebrow?, media?, signature?, title?, description?,
  resetLabel?, actions?, onError?})` - client body for `app/error.tsx`. Logs
  the error once (`onError` replaces `console.error`), shows a full-width
  44px "Try again" button and Next's digest as a reference line. Replaces the
  QKit, PayKit and StockKit pages.
- `GlobalError({reset, colors, fontFamily?, radius?, lang?, title?, description?,
  resetLabel?})` - client body for `app/global-error.tsx`; renders its own
  `html` and `body` with inline styles because the stylesheet has not loaded
  when the root layout throws. `colors` (`background`, `foreground`,
  `mutedForeground`, `primary`, `primaryForeground`) is required. Pass the
  kit's own token values (copies of its CSS variable values), not new ad-hoc
  colours. `fontFamily` and `radius` (a CSS length for the button) are
  optional and unset by default, so the kit passes its own. The content sits
  in a `main` landmark. PayKit and PrintKit can now add the file they lack.
- `NotFound({wordmark?, code?, media?, signature?, title?, description?, homeHref?, homeLabel?,
  action?, LinkComponent?})` - server-safe body for `app/not-found.tsx`.
  `code="404"` shows the big number (QKit, StockKit); `action` replaces the
  default link home. `media` (here and on `ErrorPage`, through `StatusCard`)
  puts an image or illustration in a clipped 16:9 frame above the title.
  `signature` (here, on `ErrorPage`, on `StatusCard` and on `AuthShell`) is
  the kit's one identity mark: a small glyph or illustration anchored to the
  card's top-end corner, 40px, decorative and `aria-hidden`. It takes the
  kit's colour through `currentColor` (`text-primary`), the title gains end
  padding only when it is set, and nothing renders without it. Use one per
  page; the library ships no art and the mark never animates.

  ```tsx
  <NotFound code="404" signature={<StallGlyph />} wordmark={<Wordmark />} />
  <AuthShell title="Welcome back" signature={<StallGlyph />}>...</AuthShell>
  ```
- `brandIcon(size, {monogram, background, foreground, fontFamily?, radius?})` with `ICON_SIZE`
  (32) and `APPLE_ICON_SIZE` (180) - the tile for `icon.tsx` and
  `apple-icon.tsx`. Server-safe; the kit owns the `next/og` import and the
  colour values. `fontFamily` and `radius` (px number or CSS length) are
  optional and unset by default; pass a system family rather than the kit
  display font so no font data ships to the icon route.
- `kitMetadata(kitName, overrides?)` - Next `Metadata` with title
  `{default: kitName, template: "%s | kitName"}`. A string `title` override
  becomes the default title; an object `title` (`default`, `template`,
  `absolute`) is merged over those defaults; every other field is passed
  through.
- `ThemeProvider`, `Toaster` and `Providers({children, theme?, toaster?})` -
  `ThemeProvider` is next-themes preloaded with `themeProps` from
  `@merqo/ui/next`; `Toaster` is sonner (top-right, `richColors`) that follows
  the resolved theme and gives toast action buttons a 44px touch target on
  coarse pointers (desktop size unchanged). `Providers` is both together. Needs
  the `next-themes` and `sonner` peers; replaces StockKit's local
  `theme-provider`.
- `undoToast({message, onUndo, undoLabel?, duration?, onSettle?})` - the Undo
  toast for a reversible action that has already happened. Returns
  `{id, dismiss()}`. `message` is past tense and reuses the verb of the control
  that triggered it ("Item removed" after "Remove"); `undoLabel` defaults to
  "Undo"; `duration` defaults to 8000 ms because sonner's 4 s is too short to
  reach by thumb. `onUndo` runs at most once and the toast then closes.
  `onSettle(reason)` fires exactly once with `"undone"`, `"expired"` or
  `"dismissed"` (swipe, close or `handle.dismiss()`), so a caller can defer a
  hard delete until the window closes. `dismiss()` withdraws Undo and is safe
  to repeat. It does no focus management; move focus yourself. Needs a
  `Toaster` (`Providers` renders one). Use it only when the action is truly
  reversible (a deferred commit or a soft delete); irreversible ones use
  `ConfirmDialog`. The message names the object and the outcome ("Photo
  removed"); the button verb is Undo. Keyboard users reach toasts with Alt+T,
  sonner's default hotkey. Sonner pauses the timer on hover, swipe and a hidden
  tab but not on keyboard focus, so when the toast is the only way back, pass a
  longer `duration` (or `Infinity`) to meet WCAG 2.2.1.
- `Wordmark({children, size?, href?, label?, LinkComponent?, className?})` -
  the frame only: display font, weight, tracking, a `size` of `sm`
  (`text-lg`), `md` (default, `text-xl`), `lg` or `xl` (`text-3xl`), and an
  optional link (44px tall) when `href` is set. Without `href`, `label` sets
  an `aria-label` on the plain span. The kit supplies the letters
  and any accent classes as children.
- `LegalPage({doc, kit?, wordmark?, homeHref?, LinkComponent?, className?})`
  and `legalPageMetadata(doc)` - page body and `metadata` for
  `app/legal/terms` and `app/legal/privacy`, around `LegalDocument`.
  `LegalPage` and `LegalDocument` are both usable from a Server Component:
  neither carries `"use client"`, so react-markdown and the legal text stay
  out of the client bundle. Only the Back button (an internal client module,
  not exported) hydrates.
- `AcceptTermsPage({action, next, wordmark?, title?, description?, basePath?,
  submitLabel?})` and `AcceptTermsForm` - client body for
  `app/legal/accept/page.tsx`: an `AuthShell` card with the
  `TermsAcceptanceCheckbox` and a submit that stays disabled until the box is
  ticked. `action` is the kit's server action and receives `FormData` with a
  `next` field; pass an already sanitised `next` (`safeRedirectPath`). The
  page must not run the kit's own legal gate.
- `kitDisplayName(value)` (root export, from `kit-family`) - the display name
  of a kit slug: `"qkit"` becomes `"QKit"`, case-insensitively, using the
  `name` in `KIT_FAMILY` (`QKit`, `PayKit`, `PrintKit`, `LoopKit`, `StockKit`).
  Any other string passes through unchanged. `Footer`, `kitMetadata`,
  `AboutMerqo` and `Wordmark`'s `label` apply it, so a kit can keep passing its
  slug. Display casing: kit names are PascalCase, the umbrella brand is
  lowercase `merqo`; slugs, domains and package names stay lowercase.
- `AboutMerqo({kitName?, className?, children?})` - the "Why merqo" story page
  body, shared by every kit's about page. Server-safe, with no button or link
  of its own. `kitName` (for example `"qkit"`) adds the closing "You're
  reading this on QKit" sentence; omit it on merqo itself and the
  sentence is left out. `children` render below the story, so each app passes
  its own CTA with its own routing.

```tsx
// app/error.tsx
"use client";
import { ErrorPage } from "@merqo/ui";
export default function Error(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorPage {...props} wordmark={<Wordmark size="lg" />} />;
}

// app/global-error.tsx
"use client";
import { GlobalError } from "@merqo/ui";
export default function Global(props: { reset: () => void }) {
  return (
    <GlobalError
      {...props}
      colors={{
        background: KIT_TOKENS.background,
        foreground: KIT_TOKENS.foreground,
        mutedForeground: KIT_TOKENS.mutedForeground,
        primary: KIT_TOKENS.primary,
        primaryForeground: KIT_TOKENS.primaryForeground,
      }}
      fontFamily="Georgia, serif"
      radius="0.5rem"
    />
  );
}

// app/not-found.tsx
import Link from "next/link";
import { NotFound } from "@merqo/ui";
export default function Page() {
  return <NotFound code="404" wordmark={<Wordmark />} LinkComponent={Link} />;
}

// app/icon.tsx (apple-icon.tsx: APPLE_ICON_SIZE and size 180)
import { ImageResponse } from "next/og";
import { brandIcon, ICON_SIZE } from "@merqo/ui";
export const size = ICON_SIZE;
export const contentType = "image/png";
export default function Icon() {
  return new ImageResponse(
    brandIcon(size.width, {
      monogram: "Q",
      background: KIT_TOKENS.primary,
      foreground: KIT_TOKENS.primaryForeground,
      fontFamily: "Georgia, serif",
      radius: 6,
    }),
    { ...size },
  );
}

// app/layout.tsx
export const metadata = kitMetadata("qkit", { description: "Queues for events" });
// <body><Providers>{children}</Providers></body>

// components/wordmark.tsx
export const Wordmark = (p: { size?: WordmarkSize }) => (
  <MerqoWordmark {...p} href="/" LinkComponent={Link}>
    <span className="text-primary">q</span>kit
  </MerqoWordmark>
);

// app/legal/terms/page.tsx
export const metadata = legalPageMetadata("terms");
export default () => <LegalPage doc="terms" kit="qkit" wordmark={<Wordmark />} LinkComponent={Link} />;

// app/legal/accept/page.tsx
<AcceptTermsPage action={acceptLegalTerms} next={safeRedirectPath(next, "/dashboard")} wordmark={<Wordmark />} />

// app/about/page.tsx
import Link from "next/link";
import { AboutMerqo } from "@merqo/ui";
export default () => (
  <AboutMerqo kitName="qkit">
    <Link href="/signup">Start with QKit</Link>
  </AboutMerqo>
);
```

## Money, time and entitlement helpers

Pure functions with no `"use client"`, safe to import from Server Components.
Kits must use these instead of local copies.

**Enforced rules:** money is integer SGD cents shown as `S$12.50` (always an
`S$` prefix); every date and time is shown in Singapore time (`Asia/Singapore`)
whatever the server or browser zone.

- `formatMoney(cents, { trimWholeDollars? })`: `1250` -> `S$12.50`, `-5` ->
  `-S$0.05`, `0` -> `S$0.00`, large values grouped (`S$1,234,567.89`).
  `trimWholeDollars` gives `S$16` for whole amounts. Non-finite input gives `-`.
- `formatMoneyCompact(cents)`: short money for axes and tiles. Below S$1,000 a
  whole dollar (`4250` -> `S$43`), below S$1,000,000 thousands with one decimal
  (`150000` -> `S$1.5k`), else millions (`250000000` -> `S$2.5M`; M is the last
  tier). An amount that rounds into the next tier moves up (`99995` -> `S$1.0k`).
  A negative keeps its sign before the prefix (`-S$1.5k`); one that rounds to
  zero has none. Non-finite input gives `-`.
  ```ts
  formatMoneyCompact(150_000); // "S$1.5k"
  ```
- `Money({cents, trimWholeDollars?, className?})`: `formatMoney` as a `<span>`
  with tabular figures that never wraps mid-amount. Server-safe. It adds no
  colour by sign; each kit decides that.
- `Timestamp({value, variant?, now?, className?})`: a `<time>` with an ISO
  `dateTime`. `variant` is `"relative"` (default), `"date"` (`7 Nov 2026`) or
  `"datetime"` (`7 Nov 2026, 1:30 am`); an invalid value renders `-`. `date`
  and `datetime` are plain text and server-safe. `relative` is a button: tap,
  click or Enter/Space opens a popover with the exact Singapore time, so a
  phone user never needs hover, and its `aria-label` carries both texts
  (`3h ago, 7 Nov 2026, 1:30 am`). It renders the absolute time on the server
  and on the first client render, then switches to relative after mount, so
  hydration never disagrees about "ago". Every mounted instance shares one
  once-a-minute timer that pauses while the tab is hidden. `now` fixes the
  reference time and disables the timer (tests, frozen displays).
- `centsToDollarString(cents)`: `650` -> `6.50`, for input values.
- `parseDollarsToCents(input, { allowNegative? })`: accepts a string (FormData
  value, `S$`/`$` prefix and `1,234.50` grouping allowed) or a number. Returns
  `{ ok: true, cents }` (`cents` is `undefined` for blank input) or
  `{ ok: false }`. Rounds on the decimal digits, so `1.005` is 101 cents.
- `dollarsToCents(input, opts?)`: the same, collapsed to `number | null`.
- `MAX_MONEY_CENTS`: the one cap, `Number.MAX_SAFE_INTEGER` (what `MoneyInput`
  always accepted). A kit that needs a lower business limit checks it itself.
- `formatDate`, `formatTime`, `formatDateTime`, `formatRelativeTime(input, now?)`:
  `7 Nov 2026`, `1:30 am`, `7 Nov 2026, 1:30 am`, `5m ago` / `in 3h` / `just
  now`, falling back to the date after a week. Input is an ISO string, epoch
  milliseconds or a `Date`; invalid input gives `-`.
- `formatShortDate(value)`: `10 Jul`, day and English month in SGT with no year.
  A `YYYY-MM-DD` key renders that same day, and a late-evening UTC instant lands
  on the next SGT day. Invalid input gives `-`.
  ```ts
  formatShortDate("2026-07-10"); // "10 Jul"
  ```
- `sgDayKey(input)` (`2026-11-07`), `startOfSgDay(input)` (the 00:00 SGT
  instant) and `SGT_TIME_ZONE`.
- `normalizeTelegramHandle`, `telegramLink(handle)`, `isTelegramLink(url)`:
  `normalizeTelegramHandle` accepts `@handle`, `handle`, `t.me/handle`,
  `telegram.me/handle` and `https://t.me/handle`; `telegramLink` only ever
  produces `https://t.me/<handle>` and `isTelegramLink` accepts only that
  host; `@` is stripped
  and the handle must be 5-32 letters, digits or underscores starting with a
  letter.
- `@merqo/ui/contracts`: `ENTITLEMENT_TIERS`, `entitlementTierSchema` (zod),
  `EntitlementTier` and `ENTITLEMENT_TIER_LABELS` for the wire enum
  `free | qkit | paid`. `qkit` and `paid` both display as "Pro"
  (`tierLabel` agrees). The schema still accepts the retired `starter` and
  normalises it to `qkit`. StockKit's `free`/`pro` maps to wire `free`/`paid`.

## Shared primitives (`@merqo/ui/primitives`)

The shadcn primitives the kits used to copy locally. They carry no colour, font
or radius values, only semantic Tailwind classes, so each kit's tokens drive the
look. The subpath is a plain re-export of per-module files: `cn`, `Button`,
`Badge`, `Card` and the other directive-free modules stay importable from a
Server Component, and each client primitive keeps its own `"use client"`.

```tsx
import { Button, Dialog, DialogContent, cn } from "@merqo/ui/primitives";
```

- `cn(...classes)`: `clsx` plus `tailwind-merge`.
- `Button`, `buttonVariants`, `ButtonProps`. Variants: `default`,
  `destructive`, `outline`, `secondary`, `ghost`, `link`. Sizes: `default`
  (36px), `xs` (24px), `sm` (32px), `lg` (40px), `icon`, `icon-xs`, `icon-sm`,
  `icon-lg`. On coarse pointers (touch) every size is at least 44px (`lg` is
  48px), so a vendor on a tablet gets a full tap target; mouse and trackpad keep
  the compact sizes.
- `Alert`, `AlertTitle`, `AlertDescription`, `AlertProps`. Variants: `default`
  and `destructive`. Renders `role="alert"`; pass `role="status"` for a polite
  success notice. Use it for a message about a whole form or panel; a message
  beside one field stays `FormError`.
- `Input` and `Label` carry shadcn's dark-mode (`dark:bg-input/30`, dark
  invalid ring) and disabled-state classes, so `LoginForm`, `MfaForm`,
  `SocialLinksFields` and `MoneyInput` pick them up. Internal `Button`,
  `Input` and `SelectTrigger` uses such as `BackButton` grow to 44px on coarse
  pointers.
- `Input` and `SelectTrigger` are 36px (32px for `sm`) and 44px on coarse
  pointers. `Textarea` and `Label` have no size.
- `Input` takes `size="default" | "lg"`. `lg` is `h-11 rounded-xl text-base`, the
  large field style the kits used to copy as a className override; `className`
  still merges last. The native numeric `size` attribute is not accepted.
- `Badge`, `badgeVariants`, `BadgeProps`. Variants: `default`, `secondary`,
  `destructive`, `outline`, `ghost`, `link`, `muted`, `success`, `soft-destructive`
  (`bg-destructive/10 text-destructive`), `warning` (`bg-warning/12
  text-warning`) and `gold` (solid `bg-gold text-gold-foreground`, with a
  link hover). `warning` and `gold` need theme tokens the package does not
  ship: `--warning`, `--gold` and `--gold-foreground`. Define them in each
  kit's `globals.css` in `:root` and `.dark`, and map them in `@theme inline`
  (`--color-warning: var(--warning)`, `--color-gold: var(--gold)`,
  `--color-gold-foreground: var(--gold-foreground)`), as for `--success`
  above. Text on its background must reach at least 4.5:1 in light and dark.
  A kit that lacks a token renders that badge blank, so add any missing one
  when you move the pin. `--warning` exists in QKit and PrintKit; `--gold` and
  `--gold-foreground` exist in LoopKit and merqo. PayKit and StockKit have
  none of the three.
- `Select`, `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectGroup`,
  `SelectItem`, `SelectLabel`, `SelectSeparator`, `SelectScrollUpButton`,
  `SelectScrollDownButton`.
- `Switch` (`size`: `default` or `sm`), `Checkbox`. Both keep their compact desktop size and get a 44px hit area on coarse pointers. The hit area extends beyond the visible control (about 13px above and below the `Switch`, 14px around the `Checkbox`), so dense rows should leave that space.
- `RadioGroup`, `RadioGroupItem`. The item is a compact `size-4` circle with no
  coarse min-height. For touch, wrap the item and its text in a `<label>` row
  with `min-h-11` (44px) so the whole row is the target:

  ```tsx
  <RadioGroup defaultValue="card" onValueChange={setMethod}>
    <label className="flex min-h-11 items-center gap-3">
      <RadioGroupItem value="card" />
      Card
    </label>
    <label className="flex min-h-11 items-center gap-3">
      <RadioGroupItem value="cash" />
      Cash
    </label>
  </RadioGroup>
  ```
- `Command`, `CommandInput`, `CommandList`, `CommandEmpty`, `CommandGroup`,
  `CommandItem`, `CommandSeparator`, `CommandDialog` (built on `cmdk`, which
  `@merqo/ui` installs for you). `CommandItem` and the `CommandInput` row get
  `pointer-coarse:min-h-11`. `CommandDialog` wraps the command in the shared
  `Dialog`:

  ```tsx
  <Command>
    <CommandInput placeholder="Search products" />
    <CommandList>
      <CommandEmpty>No products found</CommandEmpty>
      <CommandGroup heading="Products">
        <CommandItem onSelect={pick}>Espresso</CommandItem>
      </CommandGroup>
    </CommandList>
  </Command>
  ```

  `CommandDialog` takes the `Dialog` props plus `title` (default
  `"Command Palette"`) and `description` (default `"Search for a command to
  run"`). Both render in a screen-reader-only header that names the dialog, so
  pass your own when the default does not fit:

  ```tsx
  <CommandDialog
    open={open}
    onOpenChange={setOpen}
    title="Find a product"
    description="Search the catalogue"
  >
    <CommandInput placeholder="Search products" />
    <CommandList>
      <CommandItem onSelect={pick}>Espresso</CommandItem>
    </CommandList>
  </CommandDialog>
  ```
- `Dialog`, `DialogTrigger`, `DialogContent`, `DialogHeader`, `DialogFooter`,
  `DialogTitle`, `DialogDescription`, `DialogClose`, `DialogOverlay`,
  `DialogPortal`. `DialogContent` and `AlertDialogContent` lay out as a grid with one `minmax(0,1fr)` column, so wide children wrap or truncate inside the dialog instead of widening it; pass `grid-cols-*` in `className` to override.
- `AlertDialog`, `AlertDialogTrigger`, `AlertDialogContent`,
  `AlertDialogHeader`, `AlertDialogFooter`, `AlertDialogTitle`,
  `AlertDialogDescription`, `AlertDialogAction`, `AlertDialogCancel`.
- `Popover`, `PopoverTrigger`, `PopoverAnchor`, `PopoverContent`.
- `Sheet`, `SheetTrigger`, `SheetClose`, `SheetContent`, `SheetHeader`,
  `SheetFooter`, `SheetTitle`, `SheetDescription`. `SheetContent` takes
  `side` and `showCloseButton` (default `true`; `false` drops the built-in X
  so the sheet supplies its own `SheetClose`)). The built-in close button gets a 44px hit area on coarse pointers without moving the icon. The sheet opens in 300ms and closes in 200ms. `Dialog` close buttons get the same hit area. Sheet, dialog, alert dialog, dropdown menu, popover, tooltip and select content follow one reduced-motion contract: under `prefers-reduced-motion` the duration drops to 1ms (the animation still ends, so the layer unmounts on time), the slide and zoom offsets are zeroed and only the fade remains. Modal layers enter in 300ms and leave in 200ms; menus, popovers, select and tooltip enter in 200ms and leave in 150ms. Every `Button` variant has a pressed state (colour step and a 0.98 scale, dropped under reduced motion) that fires on touch. Dropdown menu and select items are at least 44px tall on coarse pointers, and the close buttons show a focus ring for keyboard focus only.
- `DropdownMenu`, `DropdownMenuTrigger`, `DropdownMenuContent`,
  `DropdownMenuItem`, `DropdownMenuLabel`, `DropdownMenuSeparator`,
  `DropdownMenuGroup`, `DropdownMenuRadioGroup`, `DropdownMenuRadioItem`, `DropdownMenuSub`,
  `DropdownMenuSubTrigger`, `DropdownMenuSubContent`.
- `Toggle`, `toggleVariants`, `ToggleGroup`, `ToggleGroupItem`. Variants:
  `default`, `outline`; sizes `default` (36px), `sm` (32px), `lg` (40px), all
  44px on coarse pointers. `ToggleGroup` takes `spacing` (default `0`): at `0`
  the items fuse into one segmented control, above `0` they are separate with
  that gap.
- `Empty`, `EmptyHeader`, `EmptyMedia`, `EmptyTitle`, `EmptyDescription`,
  `EmptyContent`: the shadcn empty-state parts `EmptyState` is built on.
  `Empty` keeps upstream `flex-1`, so it grows in a flex layout (`EmptyState`
  sets `flex-none`); it has no `md:p-12`, so a padding class always wins. Do not
  use `EmptyMedia variant="icon"` (the tinted square tile) for a kit's empty
  states; the bare default variant is the house style.
- `Item`, `ItemGroup`, `ItemSeparator`, `ItemMedia`, `ItemContent`,
  `ItemTitle`, `ItemDescription`, `ItemActions`, `ItemHeader`, `ItemFooter`:
  the shadcn row (media, title, description, actions). `Item asChild` turns a
  row into a link. Use it for sample rows in `EmptyState preview`.
- `Spinner`: `role="status"` with `aria-label="Loading"`; it stops spinning
  under `prefers-reduced-motion`. A spinner only goes inside the control that
  is busy, never centred in content: content that is loading shows its shape
  with `Skeleton`. When the parent already announces the busy state with
  `aria-busy`, pass `aria-hidden="true"` so it is not announced twice.
- `Skeleton`: pulsing placeholder block; it stops pulsing under
  `prefers-reduced-motion`. To cross-fade into the loaded content, give the
  content's wrapper `transition-opacity duration-200 ease-out starting:opacity-0
  motion-reduce:duration-1` so it fades in when it replaces the skeleton. The
  component itself stays unchanged.
- `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`. A sliding indicator
  (`data-slot="tabs-indicator"`) sits behind the active trigger and follows
  click, touch, arrow keys and controlled changes over 200ms; mount and resize
  snap, and reduced motion collapses the slide to 1ms. Until the list is
  measured (server render) the active trigger carries the tint itself. The
  colour still eases over 200ms.
- `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`,
  `CardContent`, `CardFooter`.
- `Tooltip`, `TooltipTrigger`, `TooltipContent`, `TooltipProvider`. A tooltip
  opens on hover and keyboard focus only, so never make it the sole place a
  vendor can read something on touch; use `InfoTooltip` with `trigger="tap"`.
  `TooltipProvider` defaults to `delayDuration={300}` and
  `skipDelayDuration={300}`: the first hover settles for 300ms, then
  neighbouring tooltips open instantly while the pointer keeps browsing.
  Keyboard focus always opens at once. A `Tooltip` inside an outer
  `TooltipProvider` uses that provider's settings (so the skip delay carries
  between tooltips); without one it wraps itself in a default provider. Wrap
  the app once, and pass the props to change the delays.

### Exceptions to the no-literal rule

The package ships no colour, font or radius values, with these deliberate
exceptions. Nothing else in `src/` carries a literal colour.

- `VendorTelegramSection` QR code: `bg-white`. A scanner needs a light
  background with contrast whatever the kit theme or dark mode.
- `GoogleMark`: the four Google brand hex fills. The mark must keep Google's
  colours.
- `PhoneFrame` and `TabletFrame`: `neutral-*` device bezels. They draw
  hardware, not kit UI, and are not themed.
- `Dialog` and `AlertDialog` overlays: `bg-black/50`, a scrim that must darken
  any theme.
- `Button` and `Badge` destructive variants: `text-white` on the destructive
  fill, as upstream shadcn.

`DashboardTour` no longer has a literal: its card shadow is
`var(--shadow-lg, none)`, so a kit's own shadow token drives it.

`Input` and `Textarea` accept `showCount` (needs `maxLength`): a live
`n / max` counter under the field, `tabular-nums`, muted until 90% of the limit,
then `text-warning`, then `text-destructive` at the limit. Works controlled or
uncontrolled, never blocks typing beyond `maxLength`, and is linked by
`aria-describedby`. A polite live region announces only when the field crosses
90% and when it reaches the limit. Off by default; with it off the bare element
renders as before. `countLabels={{ warning, limit }}` translates the two
announcements (defaults: "Approaching character limit", "Character limit
reached"). Numbers render as plain digits with no grouping, so server and client markup match. The counter wraps the field in a `div`, so give width
classes to the field via `className` as usual.

## Shared tooling entries (since v0.35.0)

Four subpath exports with no React. Their peer dependencies are optional;
install only what the entries you import need.

- `@merqo/ui/eslint`: `merqoEslintPreset({ sonarjsPlugin, tsPlugin })`
  returns flat-config blocks: directive hygiene (`eslint-comments`,
  unused-disable errors), own-line comments, code-smell limits
  (`max-lines` 500, `complexity` 15, `max-params` 4), a ban on colour
  literals in `src/**`, and the em dash copy rule. Pass the kit's own
  plugin objects so ESLint sees one instance of each:

  ```js
  import sonarjs from "eslint-plugin-sonarjs";
  import { merqoEslintPreset } from "@merqo/ui/eslint";

  export default [
    // next config, kit ignores, kit-local rules (e.g. no-use-before-define)
    ...merqoEslintPreset({
      sonarjsPlugin: sonarjs.configs.recommended.plugins.sonarjs,
      tsPlugin: typescriptEslintPlugin,
    }),
  ];
  ```

  The preset adds no `@typescript-eslint/no-use-before-define`; kits keep
  their own. Test files, `scripts/**` and `e2e/**` are exempt from inline
  comment, size and colour rules.

  `merqoNoLocalCopies({ allow? })` is a separate flat-config helper, not part
  of the preset. It reports an import, re-export or dynamic `import()` of a
  kit-local module (`@/...`, `~/...`, `src/...` or a relative path), and any
  file that lives at such a path, when @merqo/ui ships the same piece. The
  message names the replacement import. Imports from `@merqo/ui` itself are
  never flagged. Patterns are anchored to the folders the copies live in
  (a trailing `/index` and the extension are ignored), so a same-named module
  elsewhere is left alone. A file that itself imports from `@merqo/ui` or one
  of its subpaths is a wrapper, not a copy, and is not reported as a
  definition (importing the wrapper is still reported). Turn the rule on in
  the pull request that deletes the copies:

  ```js
  import { merqoEslintPreset, merqoNoLocalCopies } from "@merqo/ui/eslint";

  export default [
    ...merqoEslintPreset({ sonarjsPlugin, tsPlugin }),
    ...merqoNoLocalCopies({ allow: ["components/landing/page-header"] }),
  ];
  ```

  `allow` lists pieces the kit keeps on purpose. Each entry is a piece id
  (`"page-header"`) or a path suffix (`"components/landing/page-header"`).
  Local prefixes (`@/`, `~/`, `src/`, `./`, `../`) and the extension are
  ignored and the match is case-insensitive. An entry skips both the imports
  of that path and the file that lives there. Flagged pieces:

  | Local module | Id | Use instead |
  | --- | --- | --- |
  | `hooks/use-async-action` | `use-async-action` | `useAsyncAction` from `@merqo/ui` |
  | `lib/tier-label` | `tier-label` | `tierLabel` from `@merqo/ui` |
  | `components/**/segmented-control` | `segmented-control` | `SegmentedControl` from `@merqo/ui` |
  | `components/page-header`, `components/widgets/page-header` | `page-header` | `PageHeader` from `@merqo/ui` |
  | `components/empty-state` | `empty-state` | `EmptyState` from `@merqo/ui` |
  | `app/**/mfa-form`, `components/**/mfa-form` | `mfa-form` | `MfaForm` from `@merqo/ui` |
  | `lib/brand-icon` | `brand-icon` | `brandIcon` from `@merqo/ui` |
  | `components/**/status-badge` | `status-badge` | `StatusBadge` from `@merqo/ui` |
  | `components/**/confirm-dialog` | `confirm-dialog` | `ConfirmDialog` from `@merqo/ui` |
  | `app/**/audit-log`, `components/**/audit-log-table` | `audit-log` | `AuditLogTable` from `@merqo/ui` |
  | `components/**/stat-tile` | `stat-tile` | `StatTile` from `@merqo/ui` |
  | `components/stat-card`, `components/dashboard/stat-card` | `stat-card` | `StatCard` from `@merqo/ui` |
  | `app/**/dashboard-nav`, `components/**/dashboard-nav` | `dashboard-nav` | `DashboardNav` from `@merqo/ui` |
  | `components/**/dashboard-tour`, `dashboard-tour.server` | `dashboard-tour` | `DashboardTour` from `@merqo/ui` |
  | `components/**/elevated-card` | `elevated-card` | `ElevatedCard` from `@merqo/ui` |
  | `components/**/pro-lock` | `pro-lock` | `ProLock` from `@merqo/ui` |
  | `lib/feedback-schema` | `feedback-schema` | `feedbackSchema` from `@merqo/ui` |
  | `lib/telegram-link` | `telegram-link` | `telegramLink`, `normalizeTelegramHandle` from `@merqo/ui` |
  | `app/**/telegram-connect`, `components/**/telegram-connect` | `customer-telegram-connect` | `CustomerTelegramConnect` from `@merqo/ui` |
  | `app/**/vendor-telegram-connect`, `components/**/vendor-telegram-section` | `vendor-telegram-section` | `VendorTelegramSection` from `@merqo/ui`, passing `onConnect` |
  | `lib/safe-redirect` | `safe-redirect` | `safeRedirectPath` from `@merqo/ui` |
  | `lib/theme-props` | `theme-props` | `themeProps` from `@merqo/ui/next` |
  | `lib/security-headers` | `security-headers` | `buildSecurityHeaders` from `@merqo/ui/security` |
  | `lib/supabase/client` | `supabase-client` | `createSupabaseBrowserClient` from `@merqo/ui/supabase` |
  | `lib/supabase/server` | `supabase-server` | `createSupabaseServerClient`, `createSupabaseServiceClient` from `@merqo/ui/supabase/server` |
  | `lib/supabase/middleware` | `supabase-middleware` | `updateSupabaseSession` from `@merqo/ui/supabase/middleware` |
  | `lib/rate-limit` | `rate-limit` | `rateLimit`, `rateLimitStrict`, `clientIp` from `@merqo/ui/kit-api` |
  | `lib/action-result` | `action-result` | `ActionResult`, `isActionError` from `@merqo/ui/kit-api` |
  | `lib/kit-callback` | `kit-callback` | `postKitCallback` from `@merqo/ui/kit-api` |
  | `lib/kit-auth` | `kit-auth` | `verifyKitAuth`, `hashApiKey` from `@merqo/ui/kit-api` |
  | `lib/merqo-url` | `merqo-url` | `merqoBaseUrl`, `merqoUrl` from `@merqo/ui/kit-api` |
  | `lib/legal-gate` | `legal-gate` | `checkLegalAcceptance` from `@merqo/ui/auth` |
  | `ui/` or `components/ui/` `badge`, `button`, `card`, `checkbox`, `dialog`, `input`, `label`, `select`, `switch`, `tabs`, `textarea`, `tooltip` | `ui-primitive` | the same names from `@merqo/ui/primitives` |
  | `lib/utils`, only an import naming `cn` | `cn` | `cn` from `@merqo/ui/primitives`; the other helpers stay local |
  | `ui/` or `components/ui/` `alert-dialog` | `alert-dialog` | the same names from `@merqo/ui/primitives` |
  | `ui/` or `components/ui/` `popover` | `popover` | the same names from `@merqo/ui/primitives` |
  | `ui/` or `components/ui/` `sheet` | `sheet` | the same names from `@merqo/ui/primitives` |
  | `ui/` or `components/ui/` `dropdown-menu` | `dropdown-menu` | the same names from `@merqo/ui/primitives` |
  | `ui/` or `components/ui/` `toggle` | `toggle` | the same names from `@merqo/ui/primitives` |
  | `ui/` or `components/ui/` `toggle-group` | `toggle-group` | the same names from `@merqo/ui/primitives` |
  | `ui/` or `components/ui/` `skeleton` | `skeleton` | the same names from `@merqo/ui/primitives` |
  | `lib/utils`, only an import naming `FORM_LABEL_CLASS` or `FORM_ERROR_CLASS` | `form-classes` | both from `@merqo/ui` |
  | `src/app/**/error.tsx` (not `src/app/dev/`), unless it imports `ErrorPage` from `@merqo/ui` | `error-page` | render `ErrorPage` from `@merqo/ui` |
  | `src/app/**/global-error.tsx`, unless it imports `GlobalError` from `@merqo/ui` | `global-error-page` | render `GlobalError` from `@merqo/ui` |
  | `src/app/**/not-found.tsx`, unless it imports `NotFound` from `@merqo/ui` | `not-found-page` | render `NotFound` from `@merqo/ui` |

  Not flagged on purpose, because they carry kit content or wrap a shared
  piece: the wordmark, FAQ content, tour steps, help centres and guides,
  per-domain status badge maps (for example `order-status-badge`), legal
  schedules, and the kit footer, providers, `section` and `lib/money`
  wrappers. Every message ends with a reminder to add a kit's own wrapper to
  `allow`.

  The error-page rows work on the `.tsx` or `.jsx` file under `src/app/`,
  because Next.js requires it to exist: the file is reported unless it
  value-imports (or re-exports, for example
  `export { ErrorPage as default } from "@merqo/ui"`) the named export from
  the package root `@merqo/ui`. Importing only `ElevatedCard`, a type-only
  import, a subpath import or re-exporting a local page does not count; add
  the id to `allow` for a page that needs custom behaviour. Files under
  `src/app/dev/`, `.ts` helpers and imports of these files are not reported.
- `@merqo/ui/security`: `buildCsp`, `withNonceCsp` (call from `proxy.ts`
  on dynamic routes), `createNonce` and `robotsHeaderFor(VERCEL_ENV)` for
  the staging `noindex` header. `style-src` keeps `'unsafe-inline'`; with no
  nonce `script-src` falls back to `'unsafe-inline'` for static routes.
- `@merqo/ui/contracts`: `vendorActivityPayloadSchema` (Zod 4),
  `vendorStatusSchema` and `INCIDENT_KINDS`. `incidents` and `recent`
  (max 10) are optional, so a kit that does not report them yet stays valid.
- `@merqo/ui/testing`: `renderSmoke(page, routes)` visits each route on a
  signed-in Playwright page and returns the failures: 5xx, error boundary
  (default selector `[data-error-boundary="true"]`), `pageerror`, or a CSP
  violation in the console. An empty array means every route rendered.
- `@merqo/ui/testing` also exports `totpCode(secret, now?)` (RFC 6238, SHA-1,
  30 s, 6 digits; throws on a non-base32 secret) and
  `createAuthenticatedGlobalSetup({stateFile, email, password, ...})`, a
  Playwright `globalSetup` that signs a seeded account in, enrols an
  authenticator through the real `/mfa` page and saves the aal2
  `storageState`. `enabled` defaults to `MERQO_E2E_AUTH === "1"`; routes,
  selectors and URL patterns are overridable and `launch` can be injected.
  `@playwright/test` stays an optional peer, loaded only when the setup runs
  and never from the package root.

  ```ts
  // e2e/global-setup.ts
  import { createAuthenticatedGlobalSetup } from "@merqo/ui/testing";

  export const TEAM_STATE = "e2e/.auth/team.json";
  export default createAuthenticatedGlobalSetup({
    stateFile: TEAM_STATE,
    email: process.env.MERQO_E2E_TEAM_EMAIL,
    password: process.env.MERQO_E2E_TEAM_PASSWORD,
  });
  ```
- `@merqo/ui/admin` (server only, no "use client", not re-exported from the
  root): `recordAudit(client, {actorId, action, targetId, detail})` appends
  to `admin_audit` and `recordOpsEvent(client, {vendorId, kind, ref, code})`
  to `ops_events` (`ref` and `code` cut to 64 characters). `client` is a
  service-role Supabase client or a (possibly async) factory for one. Neither
  ever throws; failures are logged by message or code only. The action and
  kind names are generic parameters, so each kit keeps its own union. Kit
  queries (`summarizeIncidents`, stuck-job incidents, `order_status_events`)
  stay in the kit.
  The entry also re-exports the pure helpers server data code needs:
  `parseAdminVendorListParams`, `parseAdminActivityParams`,
  `adminVendorListHref`, `adminActivityHref`, `adminActivityRange`,
  `adminAuditEntry`, `sliceAdminPage`, `ADMIN_PAGE_SIZE`,
  `ADMIN_UNRECOGNISED_VENDOR` and their types, and as types only the shapes a
  data module builds: `AuditLogEntry`, `AdminVendorRow`, `AdminVendorDetail`,
  `AdminKeyFact` and `AdminAttentionItem`. A data module that imports from here
  does not load the root barrel; all of these are exported from the root too.

  ```ts
  import { adminActivityRange, adminAuditEntry, ADMIN_PAGE_SIZE } from "@merqo/ui/admin";
  ```

  ```ts
  import { recordAudit } from "@merqo/ui/admin";
  import { createServiceClient } from "@/lib/supabase/server";

  type Action = "order.advance" | "booth.create";
  export const audit = (actorId: string, action: Action, targetId: string | null, detail: Json) =>
    recordAudit<Action>(createServiceClient, { actorId, action, targetId, detail });
  ```

### Admin manifest and staff actions

Each kit declares what it adds to the staff `/admin` portal once, in one file.
`defineAdmin`, `adminTabs`, `adminCapabilityLabel`, `ADMIN_RISK_POLICY` and
`ADMIN_REASON_MAX` are pure, so import them from `@merqo/ui` in Server or
Client Components; `@merqo/ui/admin` re-exports them for server code.

```ts
// lib/admin.ts
import { defineAdmin } from "@merqo/ui";

export const admin = defineAdmin({
  kit: "loopkit",
  sections: [{ id: "programs", label: "Programs", href: "/admin/programs" }],
  capabilities: {
    "loopkit.program.deactivate": { label: "Turn program off", risk: "medium" },
    "loopkit.card.remove": { label: "Remove card", risk: "severe" },
  },
});
```

`sections` lists the kit's own sections only (pass `[]` for none).
`adminTabs(admin)` returns the `AdminShell` tabs: Overview, Vendors, the
kit's sections, Activity. `defineAdmin` throws when a capability is not named
`<kit>.<resource>.<action>`, a section id or href repeats, a section reuses a
required section's id, label or href, an href is outside `/admin/`, or a risk
is not one of the four below.
`adminCapabilityLabel(admin, name)` suits `AuditLogTable`'s `formatAction`;
a name the manifest lacks is humanised.

| Risk | Confirm | Reason | Typed phrase | Audit |
|---|---|---|---|---|
| `low` | no | no | no | one row after success, best effort |
| `medium` | yes | no | no | one row after success, best effort |
| `high` | yes | yes | no | must be written first, or the action stops |
| `severe` | yes | yes | yes | must be written first, or the action stops |

A `low` or `medium` capability can ask for the `high` audit order with
`strictAudit: true`. Confirmation and the reason still follow its risk level,
and no capability can switch the strict order off.

```ts
"printkit.bench_booth.create": { label: "Create test booth", risk: "low", strictAudit: true },
```

The server enforces the access check, the reason and the audit. Confirmation is
the UI's job, and the typed phrase is a UI guard only: the server never sees or
checks it.

```ts
// app/admin/actions.ts
"use server";
import { createAdminAction } from "@merqo/ui/admin";
import { admin } from "@/lib/admin";

const run = createAdminAction({
  manifest: admin,
  requireAdmin, // async, resolves to the acting user's id
  audit: createServiceClient,
});

export async function removeCard(cardId: string, reason: string) {
  return run("loopkit.card.remove", { targetId: cardId, reason }, async () => {
    const { error } = await deleteCard(cardId);
    return error
      ? { success: false, error: "Could not remove the card. Try again." }
      : { success: true };
  });
}
```

- The callback returns an `ActionResult`. Its own `error` reaches the caller,
  and `success: false` counts as failed.
- A thrown error is logged on the server and replaced with a plain message.
  Next's `redirect` and `notFound` pass through, from `requireAdmin` too. A
  redirect counts as success, `notFound` as failure.
- `requireAdmin` resolving to anything but a non-empty string refuses the run.
- `reason` is trimmed, cut to 500 characters and stored as `detail.reason`.
  One made only of whitespace and zero-width characters counts as missing.
- NUL and unpaired surrogates, which a `jsonb` column rejects, are removed from
  `reason` and from every key and string in `detail`, nested ones included.
- High, severe and `strictAudit` runs write two rows that share
  `detail.correlationId`: `detail.outcome` is `"started"`, then `"completed"` or
  `"failed"`. The second row is best effort, so a lone `"started"` row means the
  outcome is unknown. Rows are never updated.
- `detail` must be a plain, JSON-serialisable object. `reason`, `outcome` and
  `correlationId` are the runner's keys: yours are dropped at every risk level.
  Detail that cannot be stored as a JSON object (a cycle, a `BigInt`) is
  replaced with `{ detailError: "unserialisable" }`, and the row is still
  written. NUL and unpaired surrogates are removed from `targetId` too.

### Enforcing the admin standard

Two opt-in checks a kit turns on once. Where each kit stands is in
[the admin scorecard](docs/admin-scorecard.md).

#### Contract test

```ts
// app/admin/contract.test.ts
import path from "node:path";
import { checkAdminContract } from "@merqo/ui/testing";
import { expect, it } from "vitest";
import { admin } from "@/lib/admin";

it("meets the admin portal standard", () => {
  expect(
    checkAdminContract({
      manifest: admin,
      adminDir: path.resolve(process.cwd(), "src/app/admin"),
      // Folders with pages but no tab, on purpose.
      allowUndeclared: [],
    }),
  ).toEqual([]);
});
```

It returns one string per problem and reports:

- a tab from `adminTabs(admin)` with no `page` file (route groups are seen
  through);
- no vendor detail page (`vendors/[id]`, or another single dynamic segment);
- a capability with no label, an unknown risk or a wrong name, and the other
  rules `defineAdmin` enforces;
- a top-level page folder that no tab declares, unless `allowUndeclared` lists
  it. Detail pages outside a section, such as `booths/[id]`, go there too.

It cannot see which tab list your frame renders. Pass `tabs` (the value you give
`AdminShell`) to compare its ids, hrefs and order with `adminTabs(admin)`. It
reads file names only and imports no test framework.

#### Access check lint rule

`merqoAdminAccess` is not part of `merqoEslintPreset`: add it yourself, beside
the preset.

```js
// eslint.config.mjs
import { merqoAdminAccess } from "@merqo/ui/eslint";

export default [
  // ...merqoEslintPreset and the rest of your config
  ...merqoAdminAccess({
    accessChecks: ["requireAdmin"], // the default; the hub uses requireMerqoTeam
    // createAdminAction runners, or your own helpers that check access first
    runners: ["runAdminAction"],
    severity: "error", // the default
  }),
];
```

In files under `app/admin/` (with or without `src/`, route groups included) it
checks the default export, `generateMetadata` and `generateViewport` of `page`
and `layout`, the
HTTP handlers of `route`, every export of a `"use server"` module and every
inline `"use server"` function. Each must await the access check, or await or
return a runner call, before it awaits or calls anything else.

- The check counts only as a top-level statement of the function. Inside an
  `if`, `try`, loop, closure, conditional expression, logical assignment,
  destructuring default, optional call or `Promise.all` it does not. An
  optional call to the check or a runner (`requireAdmin?.()`) is skipped when
  the function is missing, so it does not count either.
- Before it, any other call, `new`, tagged template or `import()` is reported,
  awaited or not, because an un-awaited call has already started. That covers
  arguments to the check or the runner and parameter defaults. So does
  returning markup.
- The only things allowed first work on the function's own arguments:
  awaiting them (`await params`, `await searchParams`); `Promise.all` of them;
  their `json`, `formData`, `text`, `arrayBuffer`, `blob`, `get`, `getAll` and
  `has` methods; and `Number`, `String`, `Boolean` and `decodeURIComponent` of
  them. A value taken out of them into a new name is no longer an argument, so
  convert it after the check.
- A page or layout whose body is only `redirect()`, `permanentRedirect()` or
  `notFound()`, with no call in its arguments, needs no check.
- It fails closed. An export it cannot follow (re-exported from another module,
  wrapped as `withX(fn)`, a `let`, a class) is reported.
- It matches names, not imports, and does not follow calls. It does not see
  server actions kept outside `app/admin/`, or `template` and `default` files.
  Test files are ignored.

A sign-out action needs no admin rights. Keep it outside `app/admin/`, or
disable the rule on that line with the reason.

### Admin page templates

The overview, vendor list, vendor page and Activity page of the staff portal. A
kit supplies data; the order, wording, filters, paging and states come with the
template. All four work in a Server Component with no router: filters are
links and a GET form, and each renders its own `<main>` and page header. The
first column of the vendor list is painted `bg-card`.

State lives in the URL. `parseAdminVendorListParams(searchParams, { statuses?,
filters? })` and `parseAdminActivityParams(searchParams, manifest)` turn
untrusted `searchParams` into a typed state: the query is trimmed and cut to
100 characters, the page is at least 1, and unknown statuses, filter values,
actions and impossible dates are dropped. A reversed date range is swapped.
Actions the log holds that the manifest does not declare go in one
`legacyActions` list of `{ name, label }`, given to the activity parser and to
`AdminActivityPage` (and `AdminVendorPage`, for the labels in recent activity).
That covers names only old rows use, and live vendor, device and system actions
that are not staff buttons. A manifest capability wins a shared name.
`adminVendorListHref` and `adminActivityHref` build the URL back; any change
without a `page` returns to page 1.

`result` is `{ rows, total }` for the current page, or `null` when loading
failed. `pageSize` (default `ADMIN_PAGE_SIZE`, 25) must match the query. A
list small enough to hold in memory passes
`sliceAdminPage(matchingRows, state.page)` after filtering it. A PostgREST
`range()` that starts past the last row is an error (`PGRST103`) and carries no
count. Run a separate count query (`head: true`, `count: "exact"`) with the
same filters and return `{ rows: [], total }`: the template then offers the
last page. Escape `%` and `_` before putting `state.q` in an `ilike` pattern.

A `catch` around a load must not swallow Next's `notFound()` and redirects, so
the examples share one that lets them through:

```ts
// lib/load-failed.ts
import { unstable_rethrow } from "next/navigation";

export function loadFailed(error: unknown): null {
  unstable_rethrow(error);
  console.error(error);
  return null;
}
```

Statuses read "Needs attention", "Stuck", "Quiet", "New" and "Healthy"; a
vendor without one (`status: null`) reads "No status". On `AdminVendorPage`, a
kit with no vendor status at all leaves `status` out (`undefined`) and nothing
is shown in its place; for the list, pass `statuses={[]}`. "Expiring" is qkit's: pass the same
`statuses` list to the parser and the template to offer it as a filter.
`AdminVendorStatus` renders the word elsewhere. The badges use `destructive`,
`warning`, `success`, `primary` and `muted`.

`LinkComponent` takes `next/link`'s `Link` and `FormComponent` takes
`next/form`'s `Form`. For `loading.tsx` use `AdminVendorListSkeleton`,
`AdminOverviewSkeleton`, `AdminVendorPageSkeleton` or
`AdminActivityPageSkeleton`. A `loading.tsx` at or
above a page starts the response before the page runs, so its `notFound()`
answers with status 200.

A kit's own staff page can use the templates' pieces, all from the root and
usable in a Server Component: `ADMIN_MAIN` is the class string for its `<main>`,
`<AdminLoadError what="this vendor" retryHref="?" />` is the failed state with
"Try again", and `adminActionLabel(admin, legacyActions, name)` names an audit
action the way the templates do, old actions included.

Overview. The order is fixed: heading, needs attention, key numbers, recent
activity, shortcuts, then `children`. That is also the reading, tab and phone
order; from `lg`, attention and shortcuts form a narrow left column beside the
numbers and activity.

- `attention` is a list of `{ id, title, detail?, href?, status? }`. `status`
  is a vendor status, an element of your own, or left out. `[]` reads "Nothing
  needs attention."; `null` says it failed to load.
- `metrics` is a list of `{ label, value, detail?, href? }` joined into one
  card. One to eight fill every row at any width. `href` makes the whole cell a
  link. `null` says it failed to load; `[]` drops the section.
- `activity` is `{ title?, content, action? }`. `content` is your own table or
  list and brings its own card, as `AuditLogTable` does.
- `shortcuts` is a list of `{ title, items: [{ label, value, href? }] }` blocks,
  such as counts by status. `href` makes the whole row a link.
- `title` (default "Overview"), `description`, `actions`, `retryHref` and
  `LinkComponent` work as elsewhere. `children` renders below at full width,
  with your own headings and spacing.

```tsx
// app/admin/page.tsx
export default async function Page() {
  await requireAdmin();
  const data = await loadOverview().catch(loadFailed);
  return (
    <AdminOverview
      attention={data?.attention ?? null}
      metrics={data ? [{ label: "Vendors", value: data.vendors, href: "/admin/vendors" }] : null}
      activity={data ? { content: <RecentPayments rows={data.payments} /> } : undefined}
      shortcuts={data ? [{ title: "Vendors by status", items: data.statuses }] : []}
      LinkComponent={Link}
    />
  );
}
```

Vendor list. Search and the filters share a row where both fit. `columns` adds `DataTable` columns after Vendor and Status, and
`filters` adds rows of filter links. Column `cell` functions are fine here
because the page and template are both on the server. A kit with no vendor
status passes `statuses={[]}` to the parser and the template, which drops the
Status filter and column. `children` renders between the header and the list,
also when the list is empty or failed to load, for a form or stat tiles.

```tsx
// app/admin/vendors/page.tsx
export default async function Page({ searchParams }: { searchParams: Promise<AdminSearchParams> }) {
  await requireAdmin();
  const state = parseAdminVendorListParams(await searchParams);
  const result = await listVendors(state).catch(loadFailed);
  return <AdminVendorList state={state} result={result} LinkComponent={Link} />;
}

// `status` is a column holding the words in ADMIN_VENDOR_STATUSES.
async function listVendors({ q, status, page }: AdminVendorListState) {
  const db = await createServiceClient();
  const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const from = (page - 1) * ADMIN_PAGE_SIZE;
  // The page and the past-the-end count must apply the same filters.
  const matching = (options: { count: "exact"; head?: boolean }) => {
    const query = db.from("vendors").select("id, name, status", options).ilike("name", pattern);
    return status ? query.eq("status", status) : query;
  };
  const { data, count, error } = await matching({ count: "exact" })
    .order("name")
    .range(from, from + ADMIN_PAGE_SIZE - 1);
  if (error?.code === "PGRST103") {
    const past = await matching({ count: "exact", head: true });
    if (past.error) throw past.error;
    return { rows: [], total: past.count ?? 0 };
  }
  if (error) throw error;
  const rows = data.map((v) => ({
    id: v.id,
    name: v.name,
    status: v.status,
    href: `/admin/vendors/${v.id}`,
  }));
  return { rows, total: count ?? 0 };
}
```

Vendor page. The order is fixed: header with status and up to six key facts
(extra ones are dropped with a development warning), actions, needs attention,
your `panels`, recent activity. Plans and billing change only in the hub, so
give the plan as a fact, with an `href` to the hub if wanted. Leave `actions`
out when there are none; a section with nothing to render is dropped, but a
component that itself returns null cannot be detected. Call `notFound()` for an
unknown vendor; `null` means it failed to load. From `xl` your `panels` sit in
a narrower right column beside needs attention and recent activity; on a phone they come
between the two.

Panels much taller than the other two sections leave the left column blank. Set
`panelsLayout="wide"` to stack needs attention, the panels and recent activity
at full width from `xl`, with the panels in two columns. Pass the same value to
`AdminVendorPageSkeleton`.

`firstColumnPanels` says how many of `panels` go in the first column; the rest
go in the second. It counts `panels` as you pass them, before empty ones are
dropped, and defaults to half, rounded up. A panel's column never depends on its
height, so opening something inside a panel cannot move it, or its neighbours,
to the other column. The columns therefore do not balance themselves: pick the
number that suits your panels' usual heights. If either column would be empty,
the panels take the full width. The DOM, reading and tab order do not change.

Keep every panel in the array and pass `content: null` for an empty one rather
than leaving it out: the default split counts the array, so a shorter one can
move the split.

When only the activity query fails, pass `activity: null`: the section keeps its
title and "All activity" link and shows an alert with "Try again" (`retryHref`).
An empty array still reads as nothing recorded.

```tsx
// app/admin/vendors/[id]/page.tsx
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  // loadVendor resolves to undefined for an unknown id and throws on a failure.
  const vendor = await loadVendor(id).catch(loadFailed);
  if (vendor === undefined) notFound();
  return (
    <AdminVendorPage
      manifest={admin}
      legacyActions={[{ name: "set_pricing", label: "Set pricing" }]}
      // { name, status, facts, attention: [{ id, title }], activity: rows.map(adminAuditEntry) }
      vendor={vendor}
      panels={[{ title: "Booths", content: <BoothList id={id} /> }]}
      LinkComponent={Link}
    />
  );
}
```

Activity page. Action names come from the manifest and `legacyActions`; the
action filter is left out when both are empty. Dates are Singapore days, and
`adminActivityRange(state)` gives the instants to query with.

`adminAuditEntry(row)` maps an `admin_audit` row, taking only the string
`reason` and a known `outcome` from the `detail` column. Set the rest on the row
before mapping it:

- `actor`: the staff email, or for example `"System"` on a row no person made.
  Without it `admin_id` is shown, which on a system row can be the vendor's own
  id.
- `target`: the vendor's name. Resolve a product, booth or other target to its
  vendor, or pass `null` when there is none. Only a row with no `target` at all
  shows `target_id`. Ids that are not vendors, such as an order, booking or
  printer, belong in `summary`, which fills the entry's `detail` line.
- `summary`: an optional readable line about the change, shown under the action.
  Nothing else in `detail` is shown, so build it here from what old rows hold.

`AuditLogEntry.targetHref` turns the target into a link. Add it to the mapped
entry, for example `{ ...adminAuditEntry(row), targetHref }`. The activity and
vendor pages render it with their `LinkComponent`. The target column is headed
"Vendor"; `targetLabel` renames it on the activity page, for a kit whose rows
are about something else.

A kit that keeps view events in the same table (the hub's `view_vendor`) leaves
those rows out in its own loader unless that action is the one picked in the
Action filter.

The vendor filter is off until a kit turns it on with `vendorFilter: true`;
without it `?vendor=` is ignored. With it, `state.vendor` narrows the log to one
vendor, read from `?vendor=`. It is unset when the URL has none or it is blank.
When the value cannot be used (over 254 characters, or holding control
characters) it is `ADMIN_UNRECOGNISED_VENDOR` (`"!unrecognised"`), in the state
and in the URL. Return no rows for it, as for any vendor you cannot match, and
never the whole log. The page shows "Vendor: " with `vendorName`, else the raw
value ("Not recognised" for the constant), and a "Show all vendors" link that
keeps the other filters.

- The value is untrusted. Check it against your id type (a UUID, an email)
  before building a query from it, above all a PostgREST `.or()` string, where a
  comma or a bracket changes the filter.
- Use the same query as the vendor page's activity, so both show one history.
- Link there from the vendor page with
  `activityHref={adminActivityHref("/admin/activity", { action: null, from: null, to: null, page: 1, vendor: id })}`.

A loader for a kit that keys vendors by UUID. `vendorActivity` is one narrowing
query with no limit or order of its own, used by this page and the vendor page,
which each add theirs. A kit whose vendor page merges two queries (rows that
target the vendor, and the vendor's own actions limited to its vendor actions)
rewrites them as one `.or()` with the validated id:

```ts
// lib/vendor-activity.ts
// `vendor` goes into the filter string: pass only an id already checked.
export function vendorActivity(db: Db, vendor: string, options?: { count: "exact"; head?: boolean }) {
  // Quoted, because a dot in an action name is filter syntax.
  const own = VENDOR_ACTIONS.map((name) => `"${name}"`).join(",");
  return db
    .from("admin_audit")
    .select("*", options)
    .or(`target_id.eq.${vendor},and(admin_id.eq.${vendor},action.in.(${own}))`);
}
```

```ts
// lib/admin-activity.ts
import {
  ADMIN_PAGE_SIZE,
  adminActivityRange,
  adminAuditEntry,
  type AdminActivityState,
} from "@merqo/ui/admin";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const NONE = { rows: [], total: 0 };

export async function listActivity({ vendor, action, from, to, page }: AdminActivityState) {
  const db = await createServiceClient();
  let name: string | null = null;
  if (vendor) {
    if (!UUID.test(vendor)) return { ...NONE, vendorName: name };
    const found = await db.from("vendors").select("name").eq("id", vendor).maybeSingle();
    if (found.error) throw found.error;
    if (!found.data) return { ...NONE, vendorName: name };
    name = found.data.name;
  }
  const { fromInclusive, toExclusive } = adminActivityRange({ from, to });
  const matching = (options: { count: "exact"; head?: boolean }) => {
    let query = vendor ? vendorActivity(db, vendor, options) : db.from("admin_audit").select("*", options);
    if (action) query = query.eq("action", action);
    if (fromInclusive) query = query.gte("created_at", fromInclusive);
    if (toExclusive) query = query.lt("created_at", toExclusive);
    return query;
  };
  const start = (page - 1) * ADMIN_PAGE_SIZE;
  const { data, count, error } = await matching({ count: "exact" })
    .order("created_at", { ascending: false })
    // Settles equal timestamps, so no row repeats or goes missing across pages.
    .order("id", { ascending: false })
    .range(start, start + ADMIN_PAGE_SIZE - 1);
  if (error?.code === "PGRST103") {
    const past = await matching({ count: "exact", head: true });
    if (past.error) throw past.error;
    return { rows: [], total: past.count ?? 0, vendorName: name };
  }
  if (error) throw error;
  // Set `actor` and `target` on each row first, as above.
  return { rows: data.map(adminAuditEntry), total: count ?? 0, vendorName: name };
}
```

```tsx
// app/admin/activity/page.tsx
export default async function Page({ searchParams }: { searchParams: Promise<AdminSearchParams> }) {
  await requireAdmin();
  const legacyActions = [{ name: "set_pricing", label: "Set pricing" }];
  const state = parseAdminActivityParams(await searchParams, admin, {
    legacyActions,
    vendorFilter: true,
  });
  const result = await listActivity(state).catch(loadFailed);
  return (
    <AdminActivityPage
      manifest={admin}
      legacyActions={legacyActions}
      state={state}
      result={result}
      vendorName={result?.vendorName}
      LinkComponent={Link}
    />
  );
}
```

## Next.js server helpers (`@merqo/ui/next`)

Server-only; it carries no `"use client"` and is not re-exported from the
package root. Replaces each kit's copies of `security-headers.ts`,
`proxy.ts` plumbing, `theme-props.ts`, `app/robots.ts` and `lib/env.ts`.

- `@merqo/ui/security` also exports `buildSecurityHeaders({ isDev, nonce?,
  supabaseUrl?, vercelEnv?, themeScriptHash? })`, which returns the
  `connectSrc`, `imgSrc`, `frameSrc` and `scriptSrc` lists to give
  `buildCsp`. It reads no environment: pass `process.env.*` literals.
  `nonce: true` adds `THEME_SCRIPT_HASH` (next-themes' inline bootstrap).
  `needsNonce(pathname, prefixes = NONCE_PREFIXES)` decides which routes
  render per request and so get a nonce; it matches whole path segments, so
  `/c` covers `/c/shop` and not `/contact`.
  It returns only the CSP source lists. HSTS, `X-Content-Type-Options:
  nosniff` and `Referrer-Policy` are not set here; they stay in each kit's
  `next.config.ts`.
- `createProxy({ updateSession, noncePrefixes?, supabaseUrl?, isDev?, vercelEnv? })`
  returns the kit's `proxy`: nonce CSP on per-request routes, static CSP
  elsewhere and in dev, `noindex` off production. Pass `noncePrefixes`
  explicitly with the kit's own per-request routes. The default
  `NONCE_PREFIXES` is the union of every kit's prefixes, so a statically
  prerendered page under a prefix the kit did not nonce before would lose its
  scripts. Matching is by whole path segment: `"/pay"` covers `/pay/abc` but
  no longer matches `/payments`. The kit keeps its own `config.matcher`
  because Next reads it statically:

  ```ts
  // src/proxy.ts
  import { createProxy } from "@merqo/ui/next";
  import { updateSession } from "@/lib/supabase/middleware";

  export const proxy = createProxy({
    updateSession,
    noncePrefixes: ["/admin", "/dashboard", "/login"],
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  });

  export const config = {
    matcher: [
      "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    ],
  };
  ```

- `themeProps`: spread onto next-themes' `ThemeProvider`
  (`attribute: "class"`, system default, no transition on change).
- `buildRobots({ vercelEnv, indexable? })`: body of `src/app/robots.ts`.
  Only `production` is crawlable; `indexable: false` keeps a kit closed
  even there.

  ```ts
  export default function robots() {
    return buildRobots({ vercelEnv: process.env.VERCEL_ENV });
  }
  ```

- `readPublicEnv({ NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY })`:
  throws naming the missing variable, else returns `{ supabaseUrl,
  supabasePublishableKey }`. Write the `process.env.NEXT_PUBLIC_*`
  references literally in the kit so Next inlines them.
## Supabase and auth plumbing

Four server-safe subpath entries replace the copies in each kit's
`src/lib/supabase/*`, `src/lib/legal-gate.ts` and `auth/callback/route.ts`.
`@supabase/ssr` and `@supabase/supabase-js` are optional peer dependencies;
`next` is needed for everything except `@merqo/ui/supabase`. None of these
entries carries `"use client"`. Each takes the kit's public settings as
arguments, so the package reads no environment variables.

- `@merqo/ui/supabase` (no `next` import): `createSupabaseBrowserClient<Database, "schema">({ url, publishableKey, schema?, cookieDomain? })`,
  `readAllRows(page)`, `readAllRowsResult(page)` and `listAllUsers(client)`.
  `page(from, to)` receives an inclusive range for `.range(from, to)`;
  `readAllRows` pages 1000 rows at a time until an empty page and throws on
  any failed page instead of returning a partial list, and `readAllRowsResult`
  maps that throw to `{ data: null, error }` for routes that answer 503.
  `listAllUsers` walks every `auth.admin.listUsers` page (1000 each, 50-page
  ceiling) and returns `{ data: { users: { id, email }[] } | null, error }`.
- `@merqo/ui/supabase/server` (imports `next/headers`):
  `createSupabaseServerClient(config)` for the signed-in user, and
  `createSupabaseServiceClient({ url, secretKey, schema? })`, which bypasses
  RLS, attaches no request cookies and throws when `secretKey` is empty.
  Both factories and `updateSupabaseSession` retry a GET or HEAD once when the
  connection drops (a thrown network error); writes, aborts, timeouts and
  HTTP error responses are never retried.
- `@merqo/ui/supabase/middleware` (imports `next/server`):
  `updateSupabaseSession(request, { url, publishableKey, schema?, cookieDomain?, protectedPrefixes, loginPath?, refreshPublicRoutes? })`
  refreshes the session cookies, redirects an anonymous visitor on a
  protected prefix to `loginPath` (default `/login`), treats a `getUser`
  error or throw as signed out, and expires a host-only duplicate of a shared
  domain auth cookie. Public paths skip the auth call unless
  `refreshPublicRoutes` is set (merqo uses it so a returning visitor's token
  keeps rotating).
- `@merqo/ui/auth` (imports `next/server`): `handleAuthCallback(request, options)`
  and `checkLegalAcceptance(email, options)`.

```ts
// src/lib/supabase/server.ts
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
} from "@merqo/ui/supabase/server";

const config = {
  url: publicEnv.supabaseUrl,
  publishableKey: publicEnv.supabasePublishableKey,
  schema: "qkit",
  cookieDomain: process.env.NEXT_PUBLIC_AUTH_COOKIE_DOMAIN,
};
export const createServerClient = () => createSupabaseServerClient<Database, "qkit">(config);
export const createServiceClient = () =>
  createSupabaseServiceClient<Database, "qkit">({
    url: config.url,
    secretKey: process.env.SUPABASE_SECRET_KEY,
    schema: "qkit",
  });

// src/app/auth/callback/route.ts
import { handleAuthCallback } from "@merqo/ui/auth";

export const GET = (request: Request) =>
  handleAuthCallback(request, {
    createClient: createServerClient,
    defaultNext: "/dashboard",
  });

// src/lib/legal-gate.ts
import { checkLegalAcceptance as check } from "@merqo/ui/auth";

export const checkLegalAcceptance = (email: string) =>
  check(email, {
    createClient: createServiceClient,
    customerSecret: process.env.MERQO_CUSTOMER_SECRET,
    merqoBaseUrl: process.env.MERQO_BASE_URL,
  });
```

`handleAuthCallback` options: `createClient`, `defaultNext` (the kit's
post-login target: `/dashboard`, `/post-login`, ...), `loginPath` (default
`/login`; failures go to `loginPath?error=oauth`), and the optional
`nextCookie: { name, path }` (read when the query has no `next`, cleared on
every redirect), `afterSignIn(supabase)` (StockKit creates the vendor row
here) and `recovery: { path, onRecovery? }` (a password-reset exchange goes
to `path` instead of `next`; PrintKit mints its recovery-window cookie in
`onRecovery`). `next` always goes through `safeRedirectPath`, so an absolute
URL, `//host`, `/\host` or a control character falls back to `defaultNext`.
A missing code, a failed or thrown exchange, or a throwing `afterSignIn`
redirects to the login error.
Redirects are built from the request origin, so a kit behind a proxy must make
sure that origin is the public one.

Emailed links (reset, signup confirm, invite, magic link, email change) use
`token_hash` instead of `/auth/callback?code=`. Set each Supabase email
template href to:

```
{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=<type>&redirect_to={{ .RedirectTo }}
```

`redirect_to` is inserted as-is, so it must not contain `&` or `#` (a single
`?next=/path` is fine). The kits' `<origin>/auth/callback?next=/reset-password`
is safe.

A GET must never consume the token (email scanners pre-fetch links), so each
app needs two files: a page that renders `AuthConfirmForm`, and a route whose
POST verifies. `@merqo/ui/auth` exports `handleAuthConfirm`,
`authConfirmForwardUrl`, `readAuthConfirmParams`, `isAuthConfirmType`,
`AUTH_CONFIRM_TYPES` and the `AuthConfirmType`, `AuthConfirmClient`,
`AuthConfirmOptions`, `AuthConfirmParams` and `AuthConfirmSearchParamsInput`
types. `readAuthConfirmParams` takes a `URLSearchParams` or a Next
`searchParams` object and returns null for a repeated `token_hash` or `type`.

```tsx
// src/app/auth/confirm/page.tsx
import { AuthConfirmForm, AuthConfirmInvalid, AuthShell } from "@merqo/ui";
import { readAuthConfirmParams } from "@merqo/ui/auth";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = readAuthConfirmParams(await searchParams);
  return (
    <AuthShell>
      {params ? (
        <AuthConfirmForm tokenHash={params.tokenHash} type={params.type} next={params.next} />
      ) : (
        <AuthConfirmInvalid />
      )}
    </AuthShell>
  );
}

// src/app/auth/confirm/verify/route.ts
import { handleAuthConfirm } from "@merqo/ui/auth";

export const POST = (request: Request) =>
  handleAuthConfirm(request, {
    createClient: createServerClient,
    defaultNext: "/dashboard",
    // printkit: recovery: { path: "/reset-password", onRecovery: async ({ response }) => { response.cookies.set(...) } },
  });
```

`handleAuthConfirm` options: `createClient`, `defaultNext`, `loginPath`
(default `/login`; failures go to `loginPath?error=link`), `afterSignIn` and
`recovery: { path, onRecovery? }` (a `recovery` token goes to `path`, and
`onRecovery({ supabase, data, response })` may set a cookie such as PrintKit's
recovery window). Every redirect is a 303. It rejects (to the login error) a
non-POST, an `Origin` header that differs from the request origin, a request
whose `Origin` is absent or the literal `null` (browsers send it on same-origin
form posts under `Referrer-Policy: no-referrer`) and whose `Sec-Fetch-Site` is
not `same-origin`, a missing, empty or over-512 character `token_hash`, an
unknown `type`, and a failed or thrown verification. A client that sends
neither a usable `Origin` nor `Sec-Fetch-Site` is sent to login with
`error=link`. A throwing `afterSignIn` also goes to the login error although the
session already exists, as in `handleAuthCallback`. `next` goes through
`safeRedirectPath`.

merqo's page is the entry for every kit's links (its origin is the `SiteURL`).
It first forwards a link meant for another kit, so the token is verified on the
origin that keeps the session:

```tsx
// merqo: src/app/auth/confirm/page.tsx
import { redirect } from "next/navigation";
import { AuthConfirmForm, AuthConfirmInvalid, AuthShell } from "@merqo/ui";
import { authConfirmForwardUrl, readAuthConfirmParams } from "@merqo/ui/auth";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const forward = authConfirmForwardUrl(query, {
    allowedOrigins: KIT_ORIGINS,
    selfOrigin: SITE_ORIGIN, // from env config, never the Host header
  });
  if (forward) redirect(forward);

  const params = readAuthConfirmParams(query);
  return (
    <AuthShell>
      {params ? (
        <AuthConfirmForm tokenHash={params.tokenHash} type={params.type} next={params.next} />
      ) : (
        <AuthConfirmInvalid />
      )}
    </AuthShell>
  );
}
```

`authConfirmForwardUrl` takes the request URL (string or `URL`), a
`URLSearchParams` or the page's `searchParams` object, and normalises
`allowedOrigins` and `selfOrigin` with `new URL(x).origin` (unparsable entries
are skipped). It returns `<kit origin>/auth/confirm?token_hash&type[&next]`
when `redirect_to` is an absolute https URL (http only for localhost) whose
origin exactly matches `allowedOrigins` and is not `selfOrigin`. Only the
`next` query param of `redirect_to` is kept; its path is ignored. Otherwise it
returns null and the app handles the link itself.

`checkLegalAcceptance` asks merqo's `/api/merqo/legal-status` and compares
the answer with `LEGAL_VERSIONS`. The answer is cached per lower-cased email
in the kit's `legal_check_state` table (`email`, `checked_at`, `is_current`)
for 5 minutes; a stale, invalid or future-dated row is a miss. Only a
well-formed 200 from merqo is cached (current or not). The call retries once on
a dropped connection or a 502/503/504, never on a timeout.

When merqo gives no definitive answer (timeout, network error, non-2xx, invalid
JSON or malformed body), a cached row that says current and is less than 24
hours old returns `true` with a warning, so an outage does not send a vendor to
the accept page mid-event. The row is not rewritten, so the 24 hours count from
merqo's last real answer. The cost: after a terms version bump a vendor may go
up to 24 hours without the new prompt, only while merqo is down. Every other
case fails closed (returns `false`): no row, a cached "not current", an older,
future-dated or unreadable row, a missing secret and a client error. If the
cache upsert returns `{ error }` or throws, the error is logged and merqo's
answer still stands.

## Kit API helpers

`@merqo/ui/kit-api` is a server-only subpath (no React, no `"use client"`,
not re-exported from the package root) holding the plumbing the kits used to
copy. Every helper that talks to a store or the network takes it as an
injected dependency, and none throws to the caller except `callMerqoRpc`.

- `merqoBaseUrl(env?)`: `MERQO_BASE_URL` or `https://www.merqo.io`, read per
  call. `merqoUrl(path, query?, base?, {development?})` builds an absolute
  URL and returns `null` for a non-https base (`http://localhost` only with
  `development: true`) or a `path` that would leave the base origin.
- `createMerqoClient({secret, baseUrl?, timeoutMs?, development?, fetch?})`:
  `get(path, query?)` and `post(path, body)` with a bearer secret, a 5 second
  default timeout and `redirect: "error"`. Both resolve to
  `{ok: true, status, data}` or `{ok: false, status, error}` where `error` is
  `missing_secret`, `invalid_url`, `http_error`, `invalid_json`, `timeout` or
  `network_error`. Map the result to the kit's own fail-closed policy.
- `callMerqoRpc<Args, Returns>(supabase, fnName, args)`: calls
  `supabase.schema("merqo").rpc(...)` and throws `"<fn> failed: <message>"`.
- `postKitCallback({url, secret}, body, {development?, timeoutMs?, fetch?})`:
  the signed kit callback. Refuses anything but https (and URLs with
  credentials); `http://localhost` is allowed only with `development: true`.
  Uses `redirect: "error"` and a 5 second timeout. Resolves to `{ok: true}` or
  `{ok: false, reason, status?}`; failures are logged by error name only.
- `hashApiKey(secret)` (sha256 hex) and
  `verifyKitAuth(request, {store, rateLimit?})`: checks
  `Authorization: Bearer <kit_slug>:<secret>` against a `KitKeyStore`
  (`getSecretHash`, optional `touch` and `logFailure`) using a constant-time
  compare, and resolves to `{kitSlug}` or `null`. The optional `rateLimit`
  counts attempts per client IP (`limit`) and fails closed unless
  `failOpen: true`. Secret guessing is throttled per client IP only; with
  rotating IPs it is bounded by the key's entropy. A second bucket
  (`slugLimit`, defaults to `limit`) does not cap guesses: it caps how many
  failures per slug are written to `logFailure` per window, so a flood cannot
  fill the audit log. It is checked after the secret, so a valid key always
  succeeds. Junk tokens naming a slug still reach the store lookup, bounded by
  the per-IP limit. Pass
  `trustedHeaders` to choose the IP headers (see `clientIp`). `KitKeyStore.
  logFailure` receives the request's `kitSlug`, which is untrusted: sanitise
  it before writing it anywhere.
- `rateLimit`, `rateLimitStrict` and `rateLimitCheck` over a
  `RateLimitStore` (`hit(key, limit, windowSeconds)` resolves true while
  within the limit). `rateLimit` fails open on a store error,
  `rateLimitStrict` fails closed, `rateLimitCheck` returns
  `"ok" | "limited" | "error"`. `clientIp(headers, {trustedHeaders?})` returns a
  valid IP from the first trusted header present, or `null`. The default is
  `["x-vercel-forwarded-for"]`, which is trustworthy only on Vercel, where
  the edge overwrites it. Behind any proxy that does not overwrite the
  headers you list, a client can forge its IP: set `trustedHeaders` to
  what your proxy sets (`x-forwarded-for` uses the last hop) or treat the
  result as spoofable. `x-real-ip` is never read unless listed.
  `digest(value)` is sha256 hex for counter keys;
  `createMemoryRateLimitStore()` is a per-process fixed-window store for
  tests.
- `ActionResult<T>` and `isActionError(result)`: the Server Action result
  shape, `{success: true} & T` or `{success: false, error}`.

## Card and heading recipe

Shared components draw cards and headings from one recipe (`src/recipes.ts`,
private), all from semantic classes so each kit's own tokens drive the look.

- **Standalone surface** (`rounded-2xl border bg-card shadow-sm`): the page's
  primary object, the only lifted card. `ElevatedCard` (`AuthShell`,
  `StatusCard`, `Section surface="elevated"`).
- **In-page group** (`rounded-xl border bg-card`, no shadow): a box inside a
  page or inside a surface, usually repeated. `PricingLadder` tiers and note
  boxes, `Faq` items, the `AuditLogTable` frame, the default `Section` card
  (so `VendorTelegramSection`), `EmptyState` (dashed) and the `ImageUploader`
  drop zone.
- **Label** (`text-sm font-medium text-muted-foreground`, sentence case): form
  field labels, `JourneyStep` labels (in `text-primary`) and the `StatusCard`
  kicker. Badges, chips and `AuditLogTable` column headings use the smaller
  caption size.
- **Eyebrow** (`text-xs font-semibold uppercase tracking-wider`): page-level
  section labels only, `Section`, `PageHeader`, `Faq`.
- **Page title** (`font-display text-xl sm:text-2xl font-bold tracking-tight
  text-balance break-words`): `PageHeader`, `AuthShell`, `Faq`.
- **Card title** (`font-display text-lg font-bold tracking-tight`):
  `StatusCard`, `EmptyState`.
- **Block title** (`text-base font-semibold`): `Section`.
- **shadcn `Card`** (`rounded-xl border bg-card`, no shadow): the exported
  primitive is flat. `ElevatedCard` is the lifted one.

### Focus ring

Every keyboard focus ring is the full `ring` colour at 2px, and a kit's own
`--ring` should be at least 3:1 against both its background and its card.

- **Offset** (the default): a 2px gap in the `background` colour, so the ring
  stays distinct from a filled control. Buttons, checkboxes, switches, radios,
  toggles, segments, tabs and links. It reaches 4px beyond the control, so a
  scrolling or `overflow-hidden` container needs that much padding around it.
- **Flush**, with the border in the ring colour: bordered fields (`Input`,
  `Textarea`, the select trigger, the `ImageUploader` drop zone).
- **Inset**: unfilled controls inside a box that would clip or cover an outer
  ring (`Faq` questions, the `SearchField` clear button).

Invalid fields and destructive buttons draw the ring in the `destructive`
colour.

### Type scale and text size

Every font size in `src` comes from one rem-only scale, one size per role. It
is exported as `TYPE` (`display`, `pageTitle`, `cardTitle`, `statValue`,
`blockTitle`, `body`, `label`, `caption`) so kits can use role names.

| Role | Classes | Used for |
| --- | --- | --- |
| `display` | `text-2xl sm:text-3xl` | Marketing section headings |
| `pageTitle` | `text-xl sm:text-2xl` | `PageHeader`, `AuthShell`, `Faq` |
| `cardTitle` | `text-lg` | `StatusCard`, `EmptyState`, auth form titles, pricing tiers |
| `statValue` | `text-xl` | `StatTile` values, prices |
| `blockTitle` | `text-base` | `Section`, sheet and dialog titles, FAQ questions |
| `body` | `text-sm` | Copy, table cells, menus, buttons, errors |
| `label` | `text-sm font-medium` | Every form label |
| `caption` | `text-xs` | Badges, chips, table headers, fine print |

Nothing is smaller than `text-xs`. Inputs, select triggers and the command
input are `text-base` so iOS does not zoom on focus.

Sizes must be rem, never px: `ScreenSizeControl` and `useScreenScale` change
the root font size (50% to 200%), and only rem-based sizes follow it. A guard
test (`src/type-scale.test.ts`) fails on `text-[..px]`, inline px or numeric
`fontSize`, and sizes below `text-xs`.

- `useScreenScale(storageKey, { defaultScale? })` returns `{ scale, percent,
  canDecrease, canIncrease, decrease, increase, reset, set, isDefault }`. Steps
  are `SCREEN_SCALE_STEPS` (0.5, 0.6, 0.75, 0.85, 0.9, 1, 1.15, 1.3, 1.5, 1.75,
  2). `defaultScale` (a `ScreenScaleStep`, default 1) is shown when nothing
  valid is stored and is where `reset` returns; a non-1 default is applied to
  the root like any other scale. `AccountMenu`'s text-size list keeps the
  original eight steps (75% to 200%). The choice is stored in `localStorage` under the full
  `storageKey` you pass (for example `"qkit:scale:board"`), validated with
  zod, kept in memory when storage throws, synced across tabs, and applied to
  the root font size while mounted. Several instances share a stack: the
  original size is captured once and restored when the last one leaves, and the
  most recently applied scale wins. At a scale of 1 an instance does not own the root
  (a kit's own `html { font-size }` wins), and a `null` key does nothing.
- `ScreenSizeControl({ storageKey, defaultScale?, className? })` renders the
  `A-`, percent reset (disabled at the default) and `A+` buttons (44px touch
  targets) over that hook.

### Motion and elevation

Elevation follows meaning, not decoration. A group is flat, a surface is
`shadow-sm`, and a floating layer is `shadow-lg` (`OVERLAY_ELEVATION`). Only a
card that is tappable as a whole uses `INTERACTIVE_SURFACE`: `shadow-sm`,
deepening to `shadow-md` on hover, `shadow-xs` and a 0.98 scale while pressed.
Hover may change a shadow, never move the hit target. `INTERACTIVE_SURFACE`
and `OVERLAY_ELEVATION` are defined for adoption in follow-up slices; no
shipped component uses them yet.

Motion tokens share one ease-out curve: `MOTION_FEEDBACK` 150ms (press, hover),
`MOTION_STATE` 200ms (a control changing state), `MOTION_OVERLAY` 300ms (a
layer arriving). Exits are shorter than enters (`OVERLAY_TRANSITION` 300 in,
200 out; `POPUP_TRANSITION` 200 in, 150 out). `REDUCED_MOTION` is the one
reduced-motion contract: 1ms duration (not `animate-none`, so `animationend`
still fires), slide and zoom zeroed, opacity kept. `PRESS` is the pressed
state: a 0.98 scale that reduced motion removes. Every `hover:` has an
`active:` twin so touch gets the same feedback. `Button` and `PressButton` use
`PRESS`; the `DashboardTour` card follows the Tailwind `--shadow-lg` token (kits can
override it) instead of a literal colour.

### Auth button and errors

`AUTH_BUTTON` is the one class recipe for the full-width action that finishes an
auth step: `h-11` (44px, the touch minimum), `w-full`, `rounded-xl`,
`text-base font-semibold` plus `PRESS`. `LoginForm`, `MfaForm`,
`AuthConfirmForm` and `ResetPasswordForm` use it for their primary actions, and
the Google button in `LoginForm` shares its size. Like the other recipes it is
internal and not exported from the package.

Form-level errors (a failed submit or server response) render in the shadcn
`Alert` (`variant="destructive"`, `role="alert"`) in `LoginForm`, `MfaForm`,
`ResetPasswordForm`, `ConfirmDialog` and the `FeedbackSheet` score check. A
`LoginForm` success `notice` renders in an `Alert` with `role="status"`, so it
is announced politely. The error keeps its original `id` (`login-form-error`,
`mfa-form-error`), so the input's `aria-describedby` still points at the text.
Use `FormError` or `FORM_ERROR_CLASS` for the error beside one field, and
`Alert` for an error about the whole form.

Visual changes against earlier releases: the default `Section` card is a flat
in-page group, `rounded-xl border` with no shadow (was `rounded-lg`; pass
`surface="elevated"` for the lifted `rounded-2xl` card); `PricingLadder` tiers and `Faq` items are `rounded-xl` (was
`rounded-lg`); `AuditLogTable` frame is `rounded-xl` (was `rounded-2xl`);
`EmptyState` title is bold; `PageHeader` title was `text-3xl`; the `Faq` eyebrow is no longer monospace; every
eyebrow shares one tracking. `className` still overrides.

## Voice and alignment

Text reads along one left edge. `StatusCard` (so `ErrorPage` and `NotFound`),
the `GlobalError` fallback, the auth forms (`LoginForm`, `ResetPasswordForm`,
`MfaForm`, `AuthConfirmForm`, `AuthConfirmInvalid`), `AuditLogTable`'s empty
row, `FaqPage`'s heading, `CustomerTelegramConnect` and the stacked `Footer`
rows under `sm` are left-aligned. Centring stays only where the element is a
centred target, such as the `ImageUploader` drop tile, and in `AuthShell` via
its own `align` prop.

Copy the library ships:

- Say what happened and what to do next: "Could not sign out. Check your
  connection and try again."
- No apology, no "Please", and no "Something went wrong" as the whole message.
- Sentence case, no em dash, verbs on buttons ("Try again", "Back to home").
- Fallbacks are overridable: `AccountMenu` and `LandingAccountNav` take
  `errorMessage`, `ConfirmDialog` takes `errorMessage`, and `toErrorMessage`
  from the sheet shell takes a second `fallback` argument.
- Kits write vendor-specific copy (for example an `EmptyState` title like "No
  orders today. Share your QR to get the first one.") through the existing
  props in their own pull requests.

## Z-index scale

This package has no shared z-index token or constant — each component picks
its layer independently, following one implicit ladder. Documenting it here
so a consuming kit knows where its own page-level overlays should land
relative to these, without having to grep every component's className:

- **`z-10`** — `DashboardNav`'s mobile-menu tap-away scrim (the dimming
  backdrop behind the open mobile nav panel).
- **`z-20`** — sticky header shells: `DashboardNav`'s and `LandingNav`'s
  `<header>`, and `DashboardNav`'s mobile nav panel itself (which must sit
  above its own `z-10` scrim, and above normal page content scrolling
  beneath the sticky header).
- **`z-40`** — `DashboardTour`'s floating replay button (`fixed`,
  bottom-right on every page) — above normal content and the sticky nav,
  but below any modal-style overlay so a tour replay never traps focus
  above an open sheet/dropdown/popover.
- **`z-50`** — the transient overlay layer: `ui/dropdown-menu.tsx`,
  `ui/sheet.tsx`, `ui/popover.tsx`, `ui/tooltip.tsx`. These are the
  topmost layer in the package because they're all short-lived,
  user-triggered overlays that must never be occluded by anything else
  this package renders.

A kit adding its own overlay (a toast stack, a global modal, etc.) should
pick a value based on where in this ladder it belongs — e.g. above `z-50`
for something that must outrank an open Sheet/Popover, between `z-20` and
`z-40` for a page-level banner that shouldn't cover the tour's replay
button, etc.

## Audit trail standard

Not a shared library — each kit owns its own Supabase schema and writes its
own migration, same as everywhere else in the family (no cross-schema
queries, no shared server code). This section documents the _shape_ every
kit's audit trail should follow, the same way the Z-index scale above
documents a convention without shipping a shared constant. Written here
(2026-08-18) after a ground-truth check found the pattern already exists,
independently, in all four live kits (QKit, LoopKit, PayKit, StockKit) —
same table shape, copied kit-to-kit, but drifting in coverage. This section
exists so the next kit that adds or extends its audit trail copies the
same target, not whatever the most recently-read kit happened to do.

**Table shape** — one `admin_audit` table per kit's own schema:

```sql
create table <schema>.admin_audit (
  id         uuid primary key default gen_random_uuid(),
  admin_id   uuid not null references auth.users(id),
  action     text not null,
  target_id  uuid,
  detail     jsonb,
  created_at timestamptz not null default now()
);
create index admin_audit_created_idx on <schema>.admin_audit (created_at desc);
```

RLS: admins may `select`; no `insert`/`update`/`delete` policy for anyone —
writes only happen through the service-role client, same as the rest of
each kit's admin surface.

**Write path** — a small `recordAudit()` helper (PayKit's
`src/lib/admin-audit.ts` is the server-only reference implementation) that inserts a
row and swallows its own failure: the action being recorded must never fail
_because_ logging it failed, but a logging failure should still surface in
server logs so a broken trail doesn't go unnoticed.

**Coverage** — log every mutating action a vendor or an admin could
plausibly need to reconstruct or dispute later (plan changes, pricing
changes, refunds, payment confirmations, cancellations, redemptions), not
only today's `/admin`-route actions. A cross-kit write initiated by merqo
on a vendor's behalf (e.g. a hub-triggered plan override) should also land
a row in the _target_ kit's own `admin_audit`, attributed to the merqo
system actor — never a silent service-role bypass.

**Domain ledgers count too** — a kit's own append-only domain data (e.g.
`loopkit.stamp_events`, `paykit.transactions`, `stockkit.stock_movements`)
already serves as a vendor-facing audit trail for that kit's core activity
and doesn't need to be duplicated into `admin_audit`. A kit whose core
mutable state has no such ledger (e.g. QKit's `orders.order_status`, a
single column overwritten on every transition, no history) should add one
before calling its own audit story complete.

**Immutability** — `admin_audit` and any domain ledger should be
append-only in practice, not just by convention: nothing today stops the
service-role client itself from editing or deleting a row. A kit relying on
its audit trail for a real dispute should add a DB-level guard (revoke
`update`/`delete` from the relevant role, or a rejecting trigger) rather
than assume application code alone won't touch it later.

**Retention** — state a retention window explicitly in the kit's own
`AGENTS.md` (5 years is the reference point — Singapore's IRAS record-
keeping norm for a small business) rather than growing the table forever
with no stated policy.

**Built (2026-08-19):** `AuditLogTable` (see Components below) — a
shared render component, same class as
`VendorTelegramSection` (renders rows uniformly, each kit passes its own
data, no backend coupling inside the package), so a vendor-facing
"Activity" view can look the same across kits without each one
hand-rolling its own table. A kit can adopt it today; nothing forces
that before its own `admin_audit` coverage above is real — the
component just renders whatever rows it's given.

## Usage

```tsx
import { InfoTooltip } from "@merqo/ui";

export function SettingLabel() {
  return (
    <div className="flex items-center gap-1.5">
      <span>API rate limit</span>
      <InfoTooltip
        content="Requests over this limit are queued, not rejected."
        ariaLabel="More about the API rate limit"
      />
    </div>
  );
}
```

## Development

```bash
pnpm install --frozen-lockfile
pnpm check          # ESLint and TypeScript
pnpm build          # required before artifact regression tests
pnpm test
pnpm test:coverage  # all production source; 80% minimum in each metric
```

ESLint checks TypeScript, React Hooks and SonarJS rules, including unused values,
commented-out code and trailing application comments. Test fixtures retain narrow
exceptions for fake network values and concise case annotations. Comments explain
durable constraints or public contracts; change history belongs in commits.

Coverage thresholds apply to statements, branches, functions and lines. Generated
build output, declarations and test setup are excluded; untested production source
is included. Component tests do not replace validation in consuming applications.
Changes to this checkout reach consumers only after a deliberate version/tag
update; no release is created by these checks. A release changes `version` in
`package.json`, the install snippet above and the changelog heading together,
then tags `v<version>`. `src/release-version.test.ts` fails when they disagree.

### Render check

jsdom cannot see overflow, wrapping or tap-target size, so a local check mounts
the shared components in a real browser:

```bash
pnpm preview       # serves the preview page at http://127.0.0.1:5199
pnpm test:render   # Playwright, chromium only, at 360x800 (touch) and 1280x800
```

`preview/` holds a single page that renders the components from `src/` in their
key states, with a long stall or plan name in each group, under a neutral
shadcn theme (`preview/theme.css`, the only place literal colours are allowed).
The run asserts, per viewport: no horizontal overflow (the failing group is
named), no console errors on load or when opening each sheet, and the
FeedbackSheet opens by tap. On the touch viewport it also asserts every button,
link, input and radio/tab/menuitem is at least 44px tall; inline links inside
paragraphs are exempt. Real defects it finds are parked in `knownTapIssues()` in
`preview/render.spec.ts` with a reason, never by loosening an assertion.

Full-page and per-sheet screenshots are written to `preview/.screenshots/`
(gitignored) for a person or agent to look at; they are not pixel-diffed. This
check is local only: it is not part of CI and not part of the published
package. It needs `pnpm exec playwright install chromium` once.

### Upload and navigation contracts

Deferred image previews belong to their mounted ImageUploader. Keep its preview
value after a failed form save so commitPendingImages can retry; replace that
value after a successful save. Replacing the value or unmounting releases the
owned browser preview. A commit that already captured an upload continues;
callers still remove uploaded storage objects when their persistence fails.
Unmounting before deferred resize completes does not start an upload.

Image resizing releases decoded pixels when drawing fails and uses recognized
image MIME types for fallback extensions. Browser MIME checks are only UX:
storage policies and server validation must enforce ownership and allowed bytes.
storagePathFromPublicUrl parses a path, not an origin or authorization proof.

Money inputs reject cents outside JavaScript's safe integer range. Onboarding
tour loading, step resolution and seen-state failures are reported to the console
without creating unhandled promise rejections. Tour step markup and CSS scope
are trusted application-authored configuration, never customer HTML.
