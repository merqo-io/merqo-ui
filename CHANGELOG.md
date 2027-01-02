# Changelog

## [Unreleased]

## [0.93.0] - 2027-01-02

Kits get the new look when they move their pin, with no code change. A kit's own `--ring` should be at least 3:1 against its background and its card.

### Changed

- The `Card` primitive is flat: it loses `shadow-sm` and keeps its border, radius and padding. `ElevatedCard` and the other lifted surfaces are unchanged.
- Every keyboard focus ring is the full `ring` colour at 2px, replacing the half-strength 3px one. Filled and free-standing controls show a 2px gap in the background colour, bordered fields take the ring flush, and `Faq` questions and the `SearchField` clear button take it inside.
- Focused invalid fields and destructive buttons show a full-strength `destructive` ring.

### Fixed

- Buttons and links that had only the browser outline show the kit's focus ring, among them the `AdminShell` section links, the `ImageUploader` remove button, `ChoiceTile`, `Wordmark` and the auth form links.
- `Footer`'s default copyright line shows the current year in Singapore instead of a fixed 2026.

## [0.92.1] - 2026-12-31

### Fixed

- On a narrow card, `Section`'s `headerAside` moves to its own line below the title instead of covering it, as the "Connected" badge did to "Telegram alerts" on a 320px phone.

## [0.92.0] - 2026-12-31

### Added

- `VendorTelegramSection` takes `note`, a short muted line at the left of the footer, shown only while connected.
- `Section` takes `headerAside`, which sits at the far right of the header.

### Changed

- `VendorTelegramSection` is tidier: the "Connected" badge is at the right of the header, a divider separates a footer with the note on the left and the buttons on the right, and Disconnect is a red outline button instead of a ghost one. On a narrow card the footer buttons fill the width. `description=""` shows no sentence under the title. Every kit that shows the card gets the new look when it moves its pin, with no code change.

## [0.91.0] - 2026-12-31

### Added

- `VendorTelegramSection` takes `actions`, the app's own buttons beside Disconnect, shown only while connected.
- `Section` takes `headingRef`, which points at the title and makes it focusable from code.

### Changed

- `VendorTelegramSection` looks like the other profile cards: a `Section` header (send icon, "Just for you", "Telegram alerts"), then the app's `children` with no divider, then the status and buttons in a row at the bottom instead of beside the title. Every kit that shows the card gets the new look when it moves its pin, with no code change.

## [0.90.0] - 2026-12-30

### Added

- `VendorTelegramSection` takes `linkLifetimeMinutes` (default 30). An expired code is removed and "Get a new code" mints another in place.

### Changed

- `VendorTelegramSection` shows the QR step in a pop-up dialog instead of a panel inside the card, and keeps the "Connect Telegram" button on the card. With `onCheckConnection`, the connection is also checked on return to the page while the dialog is open, and once when it is closed. The title and close button stay in place while the rest of the dialog scrolls, and focus moves to the card heading on connecting only if it has not moved elsewhere on the page. stockkit and merqo get the new look when they move their pin, with no code change.

## [0.89.0] - 2026-12-30

### Added

- `VendorTelegramSection` takes `onCheckConnection` and `checking` (a "Check connection" button once a link is made, with a "Not connected yet" status), `description`, and `children` for the app's own alert settings in the same card.
- `VendorTelegramSection` accepts `connected="unknown"` when the app could not read the connection.

### Changed

- `VendorTelegramSection` is one compact card without the "Stay in the loop" eyebrow: the action sits beside the title and stacks on narrow cards, the QR code is larger with short steps, and an "Open Telegram" button replaces the raw link. The connected state shows a status badge. Focus moves to the link panel when it opens and to the card heading once connected.

## [0.88.0] - 2026-12-30

### Added

- `AdminActionDialog` takes `triggerAriaLabel`: the trigger's accessible name, for lists where identical buttons ("Remove") need to say which row each is for. It should contain the visible text. Without it no `aria-label` is set.

## [0.87.0] - 2026-12-29

### Added

- `AdminVendorPage` takes `panelsLayout="wide"`: from `xl`, needs attention, the kit's panels in two columns and recent activity each use the full page width. `firstColumnPanels` sets how many panels go in the first column (default half, rounded up); a panel never changes column when its height changes. `AdminVendorPageSkeleton` takes `panelsLayout` too. The default, `"side"`, is unchanged.
- `AdminVendorDetail.activity` may be `null` when only recent activity failed to load: that section shows an alert with "Try again" and the rest of the page stays usable. Code that reads `activity` through `AdminVendorDetail["activity"]` now needs a null check.

## [0.86.0] - 2026-12-28

### Added

- `ADMIN_MAIN`, `AdminLoadError` and `adminActionLabel` are exported from the root, for a kit's own staff pages. All three work in a Server Component.
- `AdminOverview`: the staff overview template (needs attention, key numbers as one joined strip, recent activity, shortcut blocks and the kit's own sections), with `AdminOverviewSkeleton`.

### Changed

- `AdminShell` and the admin page templates use one 96rem cap instead of 1024px, and the header, tabs and content share a left edge.
- `AdminVendorPage` shows up to six key facts in one row from `lg`, and puts kit `panels` in a narrower column beside needs attention and recent activity from `xl`.
- `AdminVendorList` puts search and the filters on one row where they fit.
- The admin loading skeletons follow the new layouts.
- `AuditLogTable` gives the actor column, which holds email addresses, more width than the action and target columns.
- `AdminVendorPage` shows no status when `vendor.status` is left out (`undefined`); `null` still reads "No status". A kit with no vendor status only needs the new pin.

### Fixed

- The status badge in `AdminVendorList` stays on one line; on a narrow phone the table scrolls inside its own frame.
- `AuditLogTable` breaks a long email address after "@" or "." instead of in the middle of a word.
- A linked key fact on `AdminVendorPage` sits level with the plain ones and keeps its 44px touch target.

## [0.85.1] - 2026-12-27

### Fixed

- Legal documents (terms, privacy and pilot version 2026-12-27): the Privacy Policy discloses the daily encrypted database backup stored on GitHub (GitHub listed as a sub-processor, storage outside Singapore, 30-day retention), and all documents and schedules write the umbrella brand as "merqo" and kits as QKit, PayKit, PrintKit, LoopKit and StockKit. Consumers must re-pin the same day.

## [0.85.0] - 2026-12-26

### Changed

- `FestiveBackdrop` also runs its pattern down both side margins of a wide page, from under the garland to the bottom of `main`, joining the area below the content. It stays off the content, and a margin under 60px looks as before. A kit that passes no `className` needs only the new pin. A kit that clips the backdrop through `className` must let the clip reach up to the top of `main`, however long the page is.

## [0.84.0] - 2026-12-24

### Added

- `AdminCapability` takes `strictAudit: true`, so a `low` or `medium` staff action can require the audit row to be written before the change, and stop if that write fails. No reason or confirm step is added, and `defineAdmin` rejects any other value.
- `TrendChart`: a dependency-free step or line chart of a value per day on a zero baseline. Estimated stretches are dashed and said in words, the readout works by pointer, touch and keyboard, and a hidden table lists every point.
- `VendorTelegramSection` takes `disconnectConsequence` to replace the disconnect dialog's sentence about customer order updates.

### Fixed

- `checkLegalAcceptance` no longer returns `false` when merqo gives no definitive answer (timeout, network error, non-2xx, invalid JSON or malformed body) and the cached row says current and is less than 24 hours old, so a merqo outage does not send vendors to the accept page. The row is not refreshed. A definitive "not current", a missing secret and every other case still fail closed.

## [0.83.0] - 2026-12-24

### Added

- Festive decorations that show by themselves during a festival run: `FestiveStrip`, `FestiveBackdrop`, `FestiveLoginDecoration` and `FestiveMotif`, with the `useFestival` hook and the `festivalOn` date lookup. The strip makes one entrance a day, none under reduced motion.
- `AccountMenu` takes `festiveSwitch` to add a per-device "Festive decorations" Subtle / Colour / Off row while a run is on. Subtle, the default, paints the background pattern in tones of the page background and keeps the strip and ornament in full colour.
- `AuthShell` takes `decoration`, a layer behind the card. With `FestiveLoginDecoration` showing, the area behind the wordmark and tagline stays clear of the pattern.

The admin additions below are all optional, for the kits that move their staff pages to the admin templates.

- `AdminActivityPage` filters by vendor, when a kit passes `vendorFilter: true` to `parseAdminActivityParams`: `vendor` is read into the optional `AdminActivityState.vendor`, `adminActivityHref` writes it, and the page names it (`vendorName`) with a "Show all vendors" link. A value that cannot be used is `ADMIN_UNRECOGNISED_VENDOR`, which a kit answers with no rows.
- `AuditLogEntry.targetHref` links the target; `AuditLogTable` takes `LinkComponent`, and the activity and vendor pages pass theirs through.
- `AdminVendorList` takes `children`, rendered between the header and the list, and `statuses={[]}` now hides the Status filter and column.
- `AdminActivityPage` takes `targetLabel`, default "Vendor".
- `@merqo/ui/admin` also exports the pure list and audit helpers, their types, and the data shapes a kit's loader builds.

### Changed

- `AuthShell` drops the title padding when its `signature` renders nothing.
- `DashboardNav` moves its inline links further from the wordmark while a `FestiveMotif` hangs beside it.
- `merqoAdminAccess`: an optional call such as `requireAdmin?.()` no longer counts as the access check, and the message says the check comes before anything is awaited or called.

### Fixed

- `AuditLogTable`: the column headings line up with the values, and rows no longer shift sideways against each other.
- `AdminShell`: the tab strip shows when more tabs are off-screen and keeps the active tab in view.

## [0.82.0] - 2026-12-24

### Added

- Admin portal standard, first slice. `defineAdmin` declares a kit's admin sections and staff actions; `adminTabs`, `adminCapabilityLabel`, `ADMIN_RISK_POLICY` and `ADMIN_REASON_MAX` go with it, from `@merqo/ui` or `@merqo/ui/admin`.
- `createAdminAction` (`@merqo/ui/admin`, server only) runs a staff action with the access check, required reason and audit log its risk level demands.
- `AdminActionDialog`: the button for a staff action, whose risk level picks no confirmation, confirm, confirm with a reason, or reason plus typed phrase. Low-risk actions can offer Undo.
- `AdminShell` takes `hubHref`, `hubLabel` and `account`, and accepts `adminTabs()` output as `tabs`.
- `DataTable` takes `stickyFirstColumn` to keep the first column in view while scrolling sideways.
- `AuditLogTable` entries take `reason` and `outcome`.
- `ConfirmDialog` takes `confirmDisabled` and `contentClassName`.
- Admin page templates: `AdminVendorList`, `AdminVendorPage` and `AdminActivityPage`, with `AdminVendorListSkeleton`, `AdminVendorPageSkeleton`, `AdminActivityPageSkeleton` and `AdminVendorStatus`.
- URL state for those pages: `parseAdminVendorListParams`, `parseAdminActivityParams`, `adminVendorListHref`, `adminActivityHref`, `adminActivityRange` and `sliceAdminPage`; the status words in `ADMIN_VENDOR_STATUSES`; and `adminAuditEntry` to map an `admin_audit` row, with an optional `summary` line. The activity parser and pages take `legacyActions` for names old rows use.
- `AuditLogTable` takes `targetLabel` to rename the Target column.
- `checkAdminContract` (`@merqo/ui/testing`): a kit's own test that every admin tab and the vendor detail page exist, capabilities are well formed and no undeclared section is hiding.
- `merqoAdminAccess` (`@merqo/ui/eslint`): an opt-in lint rule that reports admin pages, layouts, route handlers and server actions that do not check access first. Not part of `merqoEslintPreset`.
- `docs/admin-scorecard.md`: where each kit's staff portal stands against the standard.

### Fixed

- `DataTable` with `stickyFirstColumn`: keyboard focus no longer lands behind the pinned column, and an `align: "end"` first column right-aligns and wraps.
- `AdminActionDialog`: `disabled` set while the dialog is open now blocks Confirm too, and says so.
- `createAdminAction`: detail that cannot be stored as a JSON object is replaced with `{ detailError: "unserialisable" }` and unstorable characters are removed from `targetId` (a `targetId` that is not a string is stored as null), so neither loses the audit row.
- README: the admin vendor list example filters by and returns `status`, and the vendor page example passes `legacyActions`.

### Security

- CI only: the workflow token is limited to `contents: read` (CodeQL `actions/missing-workflow-permissions`). Nothing the kits receive changes.

## [0.81.0] - 2026-12-22

### Added

- CI now runs the Playwright render suite (`pnpm test:render`) on every pull request and push to `main`, so layout regressions at 360px and 1280px fail the build.
- `Input` and `Textarea` take an opt-in `showCount` prop (with `maxLength`) that shows a live "n / max" counter under the field. It turns warning-toned from 90% and destructive-toned at the limit, announces politely only on crossing those two points, and links to the field with `aria-describedby`. Off by default, where the plain element renders unchanged.
- `SkeletonReveal`: swaps a skeleton for loaded content with a short fade (1ms under reduced motion).
- `DataTableSkeleton`, `StatTileSkeleton` and `ListSkeleton` take `delayMs` (default 0, unchanged): the skeleton stays invisible for that long and then fades in, so a fast load never flashes one.
- `StatTile` takes `animateValue` (off by default) to count the number from its previous value to the new one. Reduced motion shows the final value at once and screen readers only hear the final text.

### Changed

- `DataTable` string cells wrap any whitespace-free run longer than 16 characters (an email, ID or URL) anywhere, so it shrinks its column instead of widening the table past its scroll wrapper at 360px. Ordinary words keep `break-words` and still wrap only at word boundaries; headers stay un-hyphenated.
- `PricingLadder` billing toggle options are 44px tall (was 36px) so they are comfortable to tap on a phone.
- `Avatar`, the `ImageUploader` preview box, and the `MfaForm` and `VendorTelegramSection` QR images keep a fixed square with a soft `bg-muted` placeholder before the image loads, so nothing jumps.
- `TabsList` shows a sliding active indicator that follows the active tab, replacing the per-trigger tint fade. Reduced motion collapses the slide.
- `PopoverContent`, `DropdownMenuContent`, `DropdownMenuSubContent` and `TooltipContent` scale out of their trigger (Radix transform origin) instead of their centre.

### Security

- Lockfile-only bump of `parse5` to 8.1.1 (GHSA-wp8c-jm64-5g84); it arrives through `jsdom`, a test-only dev dependency, so consumers are unaffected.
- Dev tooling only: the lockfile pins `minimatch` to 11.0.10, which fixes a denial-of-service issue in 11.0.6 to 11.0.9 (GHSA-3924-r96c-gp9w). Nothing the kits receive changes.

## [0.80.0] - 2026-12-19

### Changed

- `FoundersSpots` shows "Limited spots" instead of "N of CAP spots left" and the end-date or "first N vendors" line, so the Founders offer never reveals a count, cap or end date. It still renders nothing when closed or full.

## [0.79.0] - 2026-12-19

### Changed

- `DataTable` body cells wrap at word boundaries (`break-words`) instead of anywhere, so short words like status badges stay whole and only a word wider than the cell breaks. Headers no longer hyphenate (`hyphens-auto` removed).

## [0.78.0] - 2026-12-19

### Added

- `DataTableColumn.header` accepts any React node, and a new optional `id` is the column's React key (defaults to a string `header`, else the column index).

### Changed

- `DataTable` headers wrap at word boundaries (`break-words hyphens-auto`) instead of splitting anywhere, so narrow screens with many columns stay readable. `align: "end"` headers still stay on one line. String headers behave as before.

## [0.77.0] - 2026-12-15

### Added

- `PricingLadder` monthly/yearly toggle (default monthly) with a "2 months free" badge on the yearly option. Opt-in: `showBillingToggle?: boolean` (default `false`); without it the price layout is unchanged.
- `PricingLadder` opt-in paywall sections: `headline` (`true` for the default line, or any node), `showComparison` (Free vs Pro table) and `showFaq` (trial, cancel, yearly and Founders answers).
- `PlanComparisonTable` and `PaywallFaq` are exported with `rows` overrides.
- `CatalogFounders` gains optional `monthly_cents` and `annual_cents`; `FoundersSpots` takes `billing` and shows the matching Founders price when the catalog carries it. Catalogs without the fields render as before.

### Changed

- Internal: `PhoneFrame` and `TabletFrame` share one private set of neutral bezel classes (`src/device-bezel.ts`); no visual change. Added tests for `AcceptTermsForm`, `AppLink`, `brandIcon`, `ClosingCall`, `GoogleMark`, `LegalPage`, `PageHeader`, `Providers`, `StatCard`, `TierChip`, `RelativeTimestamp` and `Wordmark`.

## [0.76.0] - 2026-12-13

### Added

- `PageContainer` with `width="full" | "form"` (default `full`): one dashboard page width rule for all kits. Wrap `page.tsx` and its `loading.tsx` in the same width so the skeleton matches the page.
- `findPageWidthViolations(source)`: framework-free guard kits call from a vitest test to flag literal `max-w-*` classes in dashboard `page.tsx` and `loading.tsx` files.

## [0.75.0] - 2026-12-13

### Added

- `DashboardTour` takes an optional `onDestroyed: () => void` and `DashboardTours` an optional `onDestroyed: (tourId: string) => void`. It fires exactly once per tour run when the run ends: completed, closed by the user, replaced by a replay starting a new run, or torn down on unmount. A run that bailed before driver.js was created does not fire. Consumers can use it instead of watching `body.driver-active` with a MutationObserver.

## [0.74.1] - 2026-12-10

### Fixed

- `DialogContent` and `AlertDialogContent` now default to a single `grid-cols-[minmax(0,1fr)]` column, so a child with a wide min-content (long `whitespace-nowrap` text beside `shrink-0` buttons) no longer widens the dialog past its max width and overflows on phones. Long text now wraps or truncates inside the dialog. A consumer that needs different columns or a wider dialog passes its own `grid-cols-*` or `max-w-*` through `className`, which overrides the default.

## [0.74.0] - 2026-12-09

### Changed

- `Footer` no longer reserves bottom space for `BackToTop` unless `reserveBackToTop` is passed, and uses tighter phone padding and stack gap. Kits that render `BackToTop` (paykit, loopkit, qkit, merqo landing pages, stockkit public layout, printkit bluetooth-printers guide) must add the prop when they re-pin.

## [0.73.2] - 2026-12-06

### Added

- `authErrorMessage` maps `signup_disabled` (and "Signups not allowed for this instance") to a friendly message under the new `signup_disabled` kind.

### Fixed

- Privacy Policy (version 2026-12-06) covers qkit's optional order receipt by email: new Order receipts by email section and Resend listed as a sub-processor. Consumers must re-pin the same day.
- `NotFound` (via `StatusCard`) renders its description and home link at 16px instead of 14px.
- `ErrorPage` renders the retry button at 16px and the reference line at 14px; `GlobalError` renders its description and button at 16px.

## [0.73.1] - 2026-12-05

### Fixed

- The social icons in `SOCIAL_LINK_FIELDS` are hidden from screen readers (`aria-hidden`, empty `<title>`), so `SocialLinksFields` labels and `SocialLinksRow` links are announced once instead of twice.

## [0.73.0] - 2026-12-04

### Added

- `SCREEN_SCALE_STEPS` gains 0.5, 0.6 and 0.85, and `ScreenScaleStep` is exported.
- `useScreenScale(key, { defaultScale })` and `<ScreenSizeControl defaultScale>` let a screen choose its own default. It applies when nothing valid is stored and is where reset returns. Omitted means 1, so existing consumers are unchanged.

### Changed

- `AccountMenu`'s text-size list keeps its original eight steps (75% to 200%) rather than growing to 11 entries.

## [0.72.0] - 2026-12-04

### Added

- `SocialLinksRow({links, className?})`, the customer-facing row of social/website link chips, lifted from qkit. It uses semantic classes only (`border-border bg-background text-foreground`), renders nothing when no link is set, and has no `"use client"` so it works in Server Components. Own build entry `social-links-row`.

### Changed

- The TikTok mark in `SOCIAL_LINK_FIELDS` now renders in `currentColor` instead of its near-black brand colour, so it stays legible in dark mode. This also changes `SocialLinksFields` in every kit's profile form. Instagram and Facebook keep their brand colours.

## [0.71.0] - 2026-12-03

### Added

- Setup-flow parts upstreamed from loopkit: `Stepper`, `StickyActionBar`, `ProMark`, `ProTeaserLine`, `ChoiceTile`, `ToggleRow` and `ColorPicker`, each with its own build entry. `ProTeaserLine` takes `href` and `LinkComponent` instead of a hardcoded plan path. `ColorPicker` adds the `react-colorful` dependency; unlike loopkit's local copy, `disabled` also disables the hex field, not just the swatch.

## [0.70.1] - 2026-12-02

### Fixed

- `useScreenScale` keeps a shared stack of root font-size owners, capturing the original size once and restoring it only when the last owner releases. Two instances on one page (for example the account-menu text size and a board header control) no longer leave the root scaled after both unmount, and the remaining instance's scale is re-applied when the top one leaves.

## [0.70.0] - 2026-12-02

### Changed

- Brand display casing: kit names are PascalCase (QKit, PayKit, PrintKit, LoopKit, StockKit) and the umbrella brand is lowercase `merqo` everywhere a person reads it. This covers `AboutMerqo`, the `Footer` copyright ("a merqo kit"), the `KIT_FAMILY` names used by the account-menu switcher and the README. Identifiers (slugs, tier values, domains, package and repo names, storage keys) are unchanged.

### Added

- `kitDisplayName(value)`, exported from the package root: maps a kit slug (case-insensitive) to its PascalCase name and passes anything else through. `Footer`, `kitMetadata`, `AboutMerqo` and `Wordmark`'s `label` apply it, so kits that pass `"qkit"` now render "QKit" without changing their props.

## [0.69.1] - 2026-12-02

### Fixed

- `AboutMerqo` says printkit prints qkit orders on a receipt or label printer, not only a Bluetooth printer, since it now prints through Star CloudPRNT, Feie cloud printers and an Android or Raspberry Pi bridge.

## [0.69.0] - 2026-12-01

### Changed

- `AboutMerqo` says qkit finished its pilot in Sep 2026 and is open for founding vendors, and that the other kits are deployed and in early access.
- Pin `cross-spawn` to 7.1.2 through a `pnpm-workspace.yaml` override to clear advisory GHSA-ghv9-86vm-4v8m in the dependency audit.

## [0.68.0] - 2026-12-01

### Changed

- `AccountMenu` groups Theme and Text size under a muted "Preferences" label with a rule above and below. Text size is now a submenu (`Type` icon, "Text size · 100%") of radio presets from `SCREEN_SCALE_STEPS` that keep the menu open, replacing the A-, percent, A+ row. Submenu links under "Switch products" and the Get help submenu now carry an icon.
- Kit migration: menu order is now Profile, (Settings, Plan), Get help, Feedback, then the "Preferences" label, then `Theme · <value>` and `Text size · <percent>` menuitems, then Sign out. Tests that expected the three Text size menuitems (A-, 100%, A+) before Sign out should expect one `Text size · 100%` menuitem; the rule count is one higher (a rule above Preferences).

### Added

- `AccountMenu` takes `preferences?: AccountMenuPreference[]` to append settings in the same shape; `AccountMenuPreference` and `AccountMenuPreferenceOption` are exported.
- `useScreenScale` returns `set(scale)` to pick a step directly.

## [0.67.0] - 2026-12-01

### Added

- `csvCell`, `toCsv` and `downloadCsv`: CSV escaping with spreadsheet formula-injection guard, CRLF rows, and a UTF-8 BOM download.
- `useMediaQuery(query)`: SSR-safe `matchMedia` hook.
- `readStored`, `writeStored`, `removeStored`: JSON storage helpers that never throw.

## [0.66.0] - 2026-12-01

### Added

- `TYPE`: the rem-only type scale as role presets (`display`, `pageTitle`, `cardTitle`, `statValue`, `blockTitle`, `body`, `label`, `caption`).
- `useScreenScale(storageKey)`, `SCREEN_SCALE_STEPS` and `ScreenSizeControl`, moved from qkit's text size adjuster. The key is a full `storageKey` the kit passes, so existing saved values keep working; buttons are 44px.
- `AccountMenu` takes optional `textSizeKey`: shows a "Text size" row (A-, percent reset, A+) and keeps the saved scale applied while the menu is closed. Without it the menu is unchanged.

### Changed

- Smaller type: page titles are `text-xl sm:text-2xl` (was `text-3xl`), card titles `text-lg` (was `text-2xl`), `StatTile` values and pricing prices `text-xl` (was `text-2xl`), marketing headings step down one size, legal headings step down one size.
- Dialog, alert dialog and sheet titles, and FAQ questions, are `text-base` (was `text-lg` or unsized).
- `LoginForm` and `SocialLinksFields` labels are sentence-case `text-sm font-medium` (were uppercase `text-xs`); select group labels match.
- `SelectTrigger` and the `CommandInput` are `text-base` so iOS does not zoom on focus.
- Every px or arbitrary font size is gone (`DeviceStory`, `PhoneFrame`, `PressButton`, `DashboardTour` popover, `GlobalError`); sizes now follow the screen size adjuster.
- Internal: the `SECTION_TITLE` recipe is `BLOCK_TITLE`.

## [0.65.1] - 2026-11-30

### Changed

- **Breaking:** `fetchPlanCatalog` accepts only the flat `event_pass` shape `{ price_cents, days }`. The retired per-cup shape (`per_cup_cents`, `min_cents`, `cap_cents`) is no longer mapped, and a catalog carrying it resolves to `null`.
- `LandingAccountNav`: from `sm` up the Dashboard link sits 4px from the nav links (was 16px), matching the gap between FAQ and About. Dashboard to avatar spacing and the layout below `sm` are unchanged.
- `Avatar` and the default `ImageUploader` preview add `decoding="async"` (the preview also `loading="lazy"`) so images do not block rendering. No prop or visual change.
- `LegalDocument` (and so `LegalPage`) now renders on the server: its Back button moved into a small internal client module, so react-markdown, remark-gfm and the legal text no longer enter kit client bundles. No visible change.

- Build: an import of a `"use client"` module from another entry now stays an import of that module's own dist file instead of a directive-less shared chunk, so Server Components see the real client boundary. This changes the built imports of `DataTable`, `Timestamp` and `@merqo/ui/primitives`; exports and behaviour are unchanged.

## [0.65.0] - 2026-11-30

### Added

- `PlanCatalog.founders` (optional, nullable): `{ cap, spots_left, closes_at, open }` from merqo's `/api/plans`. Catalogs without it still parse. Exports the `CatalogFounders` type.
- `FoundersSpots`: a separate "Founders offer / {spots_left} of {cap} spots left" block with an end-date (Asia/Singapore) or "For the first {cap} vendors" line. Renders nothing when the offer is missing, closed or sold out, and never shows a price.
- `PricingLadder` renders `FoundersSpots` on the Pro (`qkit`) card when the catalog carries an open offer. `showFounders?: boolean` (default `true`) turns it off.

### Removed

- `PricingLadder`'s `founders` prop, the `FoundersOffer` type and the block that showed founder prices. The catalog's `founders` field and `FoundersSpots` replace them, and no price is shown.

## [0.64.1] - 2026-11-30

### Fixed

- `authErrorMessage`: the rate-limit and network message patterns now match whole words, so "corporate limit reached" is no longer classified as `rate_limited` and "download failed" no longer as `network`.

## [0.64.0] - 2026-11-30

### Changed (breaking for PricingLadder and EventPass consumers)

- The Starter tier is gone. `ENTITLEMENT_TIERS` is `free | qkit | paid`;
  `entitlementTierSchema` still accepts the legacy `starter` and normalises it
  to `qkit`, and `tierLabel`/`TierChip` show it as "Pro".
- `EventPass` is now `{ price_cents, days }` (a flat price for up to `days`
  consecutive days). `fetchPlanCatalog` still parses the legacy
  `{ per_cup_cents, min_cents, cap_cents, days }` shape, mapping
  `price_cents = min_cents` and preferring `price_cents` when both are sent.
- `PricingLadder`: `showPilotNotice` is removed along with the pilot copy; the
  new optional `notice` prop renders in its place. The Event Pass line reads
  "S$14 per event, up to 3 days in a row, bought before the event". Plan cards
  default to a line listing what Free and Pro include.

### Added

- `PricingLadder` `founders` prop (and `FoundersOffer` type): a separate block
  below the plans, shown while `spotsLeft > 0`.

### Fixed

- Server-rendering `<Timestamp>` threw `useState is not a function` (React
  #441) because the server entry imported hook code from a shared chunk with no
  `"use client"`. The build now marks every hook-bearing shared chunk
  (`scripts/mark-client-chunks.mjs`), and a test guards the built `dist`.

## [0.63.0] - 2026-11-28

### Added

- `usePolling` option `refetchOnFocus` (default false): also tick when the
  window regains focus, de-duplicated with the visibilitychange tick so a return
  makes one call.
- `useLeaveGuard(when, message?)`: beforeunload prompt plus a capture-phase
  confirm on links that leave the page (cross-origin included), returning a
  `() => boolean` for in-code navigation.
- `formatShortDate` (`10 Jul`, SGT) and `formatMoneyCompact` (`S$1.5k`, `S$2.5M`).
- `Badge` variants `soft-destructive`, `warning` and `gold`, so kits can drop
  local badge tones. `warning` and `gold` need `--warning`, `--gold` and
  `--gold-foreground` defined and mapped in the kit's theme.
- `RadioGroup`, `RadioGroupItem`, `Command`, `CommandInput`, `CommandList`,
  `CommandEmpty`, `CommandGroup`, `CommandItem`, `CommandSeparator` and
  `CommandDialog` in `@merqo/ui/primitives`. New dependency `cmdk`. Command
  items and the input row reach 44px on coarse pointers; wrap a radio item and
  its text in a `min-h-11` label row for touch.
- `ConfirmDialog` `body` (custom content outside the description) and
  `hideConfirm` (drop the confirm button), `LoginForm` `signUpFields` (extra
  sign-up-only fields above the email) and a `SegmentedControl` link mode
  (`{label, href, selected}` options render a `<nav>` of links with
  `aria-current="page"`; `LinkComponent` prop). No existing prop changes.
- `DeviceStory`, `Cue`, `useWide` and `useFitScale`: the layout shell of a
  tappable phone and tablet landing demo (tabs and stepper below 960px, steps
  beside a sticky device pair from 960px, `followStep` via ref). Screens, state
  and copy stay in the kit.
- `LiveRegion`: one sr-only announcer (`message`, `politeness`, `announceKey` to
  repeat an identical message) so components and kits stop hand-rolling
  `aria-live` regions.

### Changed

- `CopyButton` and `DeviceStory` announce through `LiveRegion`. `DeviceStory`'s
  announcement element is now a `<span role="status" aria-atomic="true">` (it
  was a `<p aria-live="polite">`); behaviour is otherwise unchanged.

## [0.62.1] - 2026-11-28

### Fixed

- `AboutMerqo` no longer claims qkit runs "with a few vendors" or that paykit is
  in pilot, and drops the one-account plan. qkit is "running in a pilot"; loopkit,
  paykit, stockkit and printkit are in build (built, not yet tried with vendors).
- `Footer` links (About, FAQ, sign-in, legal) and the wordmark anchor, and the
  `LandingNav` wordmark anchor, now reach a 44px touch target on phones. The
  `LandingNav` header padding drops from `py-4` to `py-3` so its height barely
  changes.

## [0.62.0] - 2026-11-27

### Added

- `DashboardNav` takes `mobileNav?: "menu" | "none"` (default `"menu"`, today's
  behaviour). `"none"` drops the burger and mobile panel so a kit with its own
  phone navigation keeps only the wordmark, account menu and tier chip.

## [0.61.2] - 2026-11-26

### Fixed

- `AboutMerqo` describes paykit as in pilot with Merqo stalls; loopkit and
  stockkit stay "in build (built, not yet tried with vendors)".

## [0.61.1] - 2026-11-25

### Fixed

- Declaration build failing in git-dependency installs (TS2742): `Empty`, `EmptyMedia`, `Item` and `ItemMedia` props now use explicit variant unions instead of types inferred from `cva()`. The public API is unchanged.

## [0.61.0] - 2026-11-25

### Added

- `Money`: `formatMoney` as a non-wrapping, tabular-figure `<span>`, server-safe, no colour by sign.
- `Timestamp`: a `<time>` in `relative` (default), `date` or `datetime` form, always in Singapore time. Relative text renders the absolute time first (hydration-safe), then updates once a minute from one shared timer that pauses in hidden tabs; tap, click or keyboard opens a popover with the exact time. `date` and `datetime` are server-safe.
- `DataTableColumn.align`: `"end"` right-aligns a column's header and cells with tabular figures and no wrapping, so amounts line up. `className="text-right"` still works; `align="end"` is the preferred form.
- `signature` slot on `AuthShell`, `StatusCard`, `ErrorPage` and `NotFound`: one optional, decorative (`aria-hidden`) identity mark in the card's top-end corner, coloured by the kit through `currentColor`. Opt-in; output is unchanged when it is not passed.
- `Empty` parts, `Item` parts and `Spinner` in `@merqo/ui/primitives` (shadcn, `Spinner` stops under reduced motion).
- `EmptyState` takes `media` (image or illustration in a fixed-aspect frame, wins over `icon`) and `preview` (sample rows, faded, inert and `aria-hidden`, above the title). `StatusCard`, `ErrorPage` and `NotFound` take `media`.
- `DropdownMenuGroup` in `@merqo/ui/primitives`.
- `DataTableSkeleton`, `StatTileSkeleton` and `ListSkeleton`: content-shaped loading placeholders (`role="status"`, `aria-busy`, sr-only `label`) built on `Skeleton` and `Item`, so kits can drop hand-rolled `animate-pulse` loading blocks.
- `Alert`, `AlertTitle` and `AlertDescription` in `@merqo/ui/primitives` (shadcn, `default` and `destructive` variants, `role="alert"` by default).
- `AUTH_BUTTON` recipe: one 44px, full-width, `rounded-xl`, semibold primary auth action with the press state.
- Local render check: `pnpm preview` serves a page mounting the shared components in their key states, and `pnpm test:render` opens it in chromium at 360px (touch) and 1280px, asserting no horizontal overflow, 44px touch targets and no console errors, and saves screenshots to `preview/.screenshots/`. Dev-only; not in CI or the published package.
- `AccountMenu`, `LandingAccountNav`, `FeedbackSheet` and `HelpSheet` take an optional `errorMessage` for failures that carry no message of their own; `toErrorMessage` in the sheet shell takes an optional `fallback`.

### Changed

- `AuditLogTable` renders `createdAt` in Singapore time by default ("7 Nov 2026, 1:30 am", via `formatDateTime`) instead of the browser locale, so server and client agree and a Server Component needs no `dateFormatter`. Kit-visible: qkit, paykit, stockkit and merqo, which use the default, now show SGT. `dateFormatter` still overrides it; the timestamp uses tabular figures.
- Wrapping over truncation: `DataTable` cells and `AuditLogTable` actor, action and target use `overflow-wrap: anywhere` (was `break-words`, which did not stop long emails and IDs widening a table past a phone). The `VendorTelegramSection` deep link wraps instead of truncating, and the `AccountMenu` subtitle wraps in the opened menu. The `AvatarIdentity` label stays truncated but carries the full text as a `title`; on touch the full value is in the opened `AccountMenu`.
- Left-aligned text across the family: `StatusCard`, `ErrorPage`, `NotFound` and the `GlobalError` fallback, the auth forms, the `AuditLogTable` empty row, `FaqPage` heading, `CustomerTelegramConnect` and the `Footer` rows under `sm` now read from the left edge. This is a visible change in all six kits (ErrorPage, NotFound, footer, auth forms); the `sm` and up footer layout is unchanged.
- Direct fallback copy: the `ErrorPage` and `GlobalError` default titles and descriptions, and the `LoginForm` pending label ("Signing in…" or "Creating account…" instead of "Please wait"), and the `AccountMenu`, sheet shell and `LandingAccountNav` fallbacks, now say what failed and what to do next, with no "Please" and no bare "Something went wrong".
- `VendorTelegramSection` drops its decorative heading icon; `Section`'s `icon` is optional.
- `EmptyState` is built on the shadcn `Empty` parts with its props unchanged. `size="compact"` drops its dashed border and card background (visible in every compact site, for example merqo's nine); the default keeps the dashed border. DOM change for kits with element selectors: the description is now a `div` instead of a `p`, the compact title is a `p` inside a title wrapper, the headline `h2` sits inside a title wrapper, and spacing comes from flex `gap` instead of margins.
- `AsyncSubmitButton`, `DownloadButton`, `ImageUploader` and `VendorTelegramSection` use `Spinner` instead of `Loader2`, hidden from assistive tech because the control already carries `aria-busy`.
- `Avatar` and `AvatarIdentity` fall back to the initials tile when the photo URL fails to load, and retry when `avatarUrl` changes.
- `Tabs` triggers use the shared focus ring (`border-ring`, 3px `ring-ring/50`) like the other primitives.
- `SheetMessageForm` errors (HelpSheet and FeedbackSheet) render in the destructive `Alert`; `role="alert"` and the `aria-describedby` id are unchanged.
- Docs: `src/ui/README.md` lists the deliberate local changes vs shadcn, the root README lists the exceptions to the no-literal rule and states that hold-to-confirm is not offered.
- Form-level errors in `LoginForm`, `MfaForm`, `ResetPasswordForm`, `ConfirmDialog` and the `FeedbackSheet` score check now render in the shadcn `Alert`; the `LoginForm` success notice is an `Alert` with `role="status"`. Ids, `aria-describedby` wiring and `role="alert"` are unchanged; field errors (`FormError`, `FORM_ERROR_CLASS`) are untouched. The primary actions of `LoginForm`, `MfaForm`, `AuthConfirmForm` and `ResetPasswordForm` share `AUTH_BUTTON` (the 48px buttons are now 44px), and the "or with email" divider drops its arbitrary text size and tracking.
- Fluid continuity motion: the `SegmentedControl` track pill slides between options, `Tabs` ease the active tint, `FaqRows` ease open like `Faq`, and the `ImageUploader` preview fades in. All CSS, 200ms, near-instant under reduced motion. `Skeleton` is unchanged; the README documents the fade-in class set for the content that replaces it.
- Motion tokens and elevation by meaning in the recipes: `MOTION_FEEDBACK` (150ms), `MOTION_STATE` (200ms), `MOTION_OVERLAY` (300ms) on one ease-out curve, `INTERACTIVE_SURFACE` for whole-card taps, `OVERLAY_ELEVATION`, and `PRESS`.
- Every `Button` variant and `PressButton` has a pressed state that fires on touch (colour step plus a 0.98 scale; reduced motion drops the scale).
- Sheet, dialog, alert dialog, dropdown menu, popover, tooltip and select share one reduced-motion contract: 1ms duration, slide and zoom zeroed, fade kept, so `animationend` still fires. Modals enter in 300ms and leave in 200ms; popups enter in 200ms and leave in 150ms.
- `DashboardTour` card follows the Tailwind `--shadow-lg` token (kits can override it) instead of a literal black `box-shadow`.
- New sentence-case label recipe replaces the uppercase tracked string on the form-field label (`FORM_LABEL_CLASS`, now `text-sm font-medium text-muted-foreground`), the `AdminShell` badge, the `StatusCard` kicker and the `AuditLogTable` column headings.
- `JourneyStep` label is sentence case in the primary colour: no longer mono, uppercase or tracked.
- The uppercase eyebrow stays on `Section`, `PageHeader` and `Faq` only.
- The default `Section` card is a flat in-page group (`rounded-xl`, no shadow); pass `surface="elevated"` for the lifted card.
- `EmptyState` uses the group recipe (`rounded-xl` at both sizes, was `rounded-2xl` by default).
- `ImageUploader` drop zone uses the group recipe (dashed) and gains a focus-visible ring and an `active:` border twin.
- `BackButton` and `LandingNav` drop their `rounded-lg` override (`rounded-md`, matching Button).
- `AccountMenu` draws rules only after the account header and before Sign out; the rule above Theme is gone.
- `DataTable`, `AuditLogTable`, `StatTile`, `PricingLadder` and `Input`: readable at 360px with nothing clipped. `DataTable` cells and headers wrap instead of staying on one line (add `whitespace-nowrap` to a column's `className` to keep one), and a new optional `caption` prop names the table for screen readers. `AuditLogTable` stacks each row below the `sm` breakpoint with Actor and Target labels. `StatTile` wraps its value and caption instead of truncating them. `PricingLadder` lets long plan names wrap and the Recommended badge drop to its own line. `Input` shows an ellipsis for a long value or placeholder.
- One card and heading recipe across the shared components (`src/recipes.ts`, private): standalone surfaces are `rounded-2xl` with a soft shadow, in-page groups are `rounded-xl` with none, one eyebrow, one page title, one card title. Visible changes: `Section` card `rounded-lg` to `rounded-2xl`; `PricingLadder` tiers and note boxes and `Faq` items `rounded-lg` to `rounded-xl`; `AuditLogTable` frame `rounded-2xl` to `rounded-xl`; `EmptyState` title semibold to bold; `PageHeader` title no longer steps to `text-4xl` when `responsive` (fixes a seven-line wrap at 360px) and the non-responsive title is now `text-3xl` too (36px to 30px, affects roughly 16 kit pages in paykit, qkit, printkit and stockkit); `PageHeader`, `Section`, `StatusCard` and `Faq` eyebrows share one tracking and `Faq` is no longer monospace; `AuthShell` and `Faq` titles use the page title recipe, and the `Faq` title loses its `sm:text-4xl` step; `PageHeader` titles move from semibold to bold and drop `leading-none`.
- `FeedbackSheet` and `HelpSheet`: a blank required message now shows "Write a message first" under the textarea instead of doing nothing. A successful send keeps the sheet open on a "Feedback sent" / "Message sent" confirmation with a Done button, instead of closing silently. Kits that relied on the sheet closing right after `onSubmit` resolves now see it close on Done. A draft is kept when the sheet is closed without sending and reset after a successful send; `HelpSheet` now keeps its draft message and category across a close too (previously it lost them).
- `FeedbackSheet`: the 0-10 score row wraps to two rows of six so each target is tappable on a phone, and has a visible question. New optional `npsLabel` prop; `AccountMenu` forwards it as `feedbackNpsLabel`.
- `AuditLogTable`: without `formatAction`, the action renders as a humanised label ("Set vendor plan") instead of the raw code. A missing target renders an empty cell with screen-reader text "No target" instead of an em dash.
- `PricingLadder`: plan prices use `tabular-nums` so digits align across cards.
- `FeedbackSheet` and `HelpSheet`: the Send button is at least 44px tall on coarse pointers (it was 36px). The local render check now opens each sheet at 360px and asserts fit, tap targets, validation and sent states.
- `AsyncSubmitButton` renders the shared `Button`: 44px tall on coarse pointers (36px with a mouse, unchanged) and a visible focus ring. Callers passing `className` still win through `tailwind-merge`.
- `TermsAcceptanceCheckbox` uses the shared `Checkbox` primitive: a 44px tap area on coarse pointers, a label that is at least 44px tall there, and a focus ring on the box and its links. The redundant `role="checkbox"` is gone.
- `SheetMessageForm` and `SheetConfirmation` (inside `FeedbackSheet` and `HelpSheet`) use the shared `Textarea` and `Button`, so the textarea and the Done button show the shared focus ring.
- `DashboardNav`: links in the mobile panel are at least 44px tall, and all nav links show a focus ring.
- `SegmentedControl`: every option shows a focus ring in both variants.

## [0.60.0] - 2026-11-23

### Changed

- Terms of Service (version 2026-11-23): "Fees and billing" and "Refunds and cancellation" now describe plan-based billing, trial, billing date, upgrades, grace period, pause, price lock and GST, all conditional on paid plans being introduced. Merging requires vendors to re-accept; kits pick it up when they move their pin.

## [0.59.1] - 2026-11-21

### Fixed

- `LandingNav` and `DashboardNav`: the burger tap-away scrim now covers the full viewport. The header's `backdrop-blur` made it the containing block for the `fixed` scrim, so it measured only the header and taps on page content left the menu open. The blur and translucent background now live on a `before:` pseudo-element, so the header no longer traps fixed descendants.

## [0.59.0] - 2026-11-21

### Added

- `LandingNav` optional `links` prop (plain `{ label, href }` data): secondary links render inline from `sm` up and collapse into a burger menu beside `end` below `sm`. Without `links` the output is unchanged.

## [0.58.0] - 2026-11-21

### Added

- `accountLabel(authUser, vendorName?)`: the shared account label chain (vendor name, `full_name`, `display_name`, email local part, "Account"). `toNavUser` now uses it.

### Changed

- `LandingAccountNav` trigger shows the stall name (`user.name`) instead of the email.

## [0.57.0] - 2026-11-21

### Added

- `AppLinkProvider` and `useAppLink` (`@merqo/ui/app-link-provider`). A kit sets its router `Link` once in a client providers file; `AccountMenu`, `DashboardNav`, `LandingAccountNav`, `LoginForm` and `ResetPasswordForm` use it when no `LinkComponent` prop is given, so Server Components no longer pass a function prop across the client boundary. The prop still wins; without a provider behaviour is unchanged.

## [0.56.1] - 2026-11-20

### Changed

- README: `LandingAccountNav` documents that `LinkComponent` can only be passed from a Client Component. `next/link` passed from a Server Component returns a 500; omit the prop or use a `"use client"` wrapper.

### Fixed

- `AccountMenu` trigger has a 44px touch target below `sm`; the layout footprint is unchanged (negative margin offsets the larger hit area, reset at `sm`).
- README import paths: `LandingNav`, `LandingAccountNav` and `toNavUser` are imported from `@merqo/ui` (the `landing-nav`, `landing-account-nav` and `nav-user` subpaths are not in `exports`), and `downloadBlob` no longer cites a `@merqo/ui/download` subpath.

## [0.56.0] - 2026-11-20

### Added

- `LandingAccountNav`: the Dashboard link plus `AccountMenu` that every kit's landing page wired by hand (Switch products, Get help form, NPS feedback, Sign out), for `LandingNav`'s `end` slot. Failed support or feedback actions surface through `onError`, defaulting to a sonner error toast.
- `toNavUser(authUser, vendorName?)`: server-safe helper that maps an auth user to the `NavUser` `LandingAccountNav` takes (name chain, https-only avatar).

### Changed

- `KIT_FAMILY` now includes printkit, so printkit also appears in every dashboard's Switch products menu.

## [0.55.0] - 2026-11-20

### Added

- `PhoneFrame` opt-ins `realistic`, `browserBar={{url}}` and `statusTime`: bezel, camera island, side keys, status bar and a Safari-style URL bar. Default rendering is unchanged.
- `TabletFrame`: bezelled tablet frame with an optional top bar.
- `Footer` `layout="compact"`: one ~64px row that wraps to two short rows on a phone.

### Changed

- `LandingNav`: horizontal padding moved from the header to the inner `max-w-6xl` box, so the nav edge matches content in a `mx-auto max-w-6xl px-5` container. Under 1152px wide nothing shifts; wider, the nav background still spans full width.

## [0.54.1] - 2026-11-20

### Changed

- `VendorTelegramSection`: Disconnect now asks for confirmation in a destructive `ConfirmDialog` before calling `onDisconnect`. The prop contract is unchanged; a failed disconnect keeps the dialog open and still reaches `onError`.

### Fixed

- `checkLegalAcceptance` caches only a definitive answer from merqo: a 500, 401, 400, invalid JSON or malformed body now returns `false` without writing `legal_check_state`, so a transient failure no longer locks vendors on `/legal/accept` for 5 minutes. Its merqo call retries once (after 100ms) on a dropped connection or a 502/503/504, never on a timeout.
- `createSupabaseServerClient`, `createSupabaseServiceClient` and `updateSupabaseSession` retry a GET or HEAD once when the connection drops, after 100ms (undici `UND_ERR_SOCKET` and similar). Writes, aborts, timeouts and HTTP error responses are not retried.
- `checkLegalAcceptance` now logs a short reason on every fail-closed path: missing `MERQO_CUSTOMER_SECRET`, non-2xx legal-status (with the status code), non-JSON or malformed body, an outdated acceptance (accepted vs required versions, as a warning) and any unexpected error. Return values are unchanged; the email and secret are never logged.

## [0.54.0] - 2026-11-19

### Added

- `ConfirmDialog` `consequence` prop: what is permanently lost, shown after the description and announced with it. Optional; existing dialogs are unchanged.
- `ConfirmDialog` `confirmPhrase` prop: a typed-confirmation field that keeps the confirm button disabled until the entry matches the phrase (trimmed, case-insensitive). Defaults `variant` to `destructive` when set.
- README "Destructive actions" guidance: reversible actions use `undoToast()`, irreversible ones `ConfirmDialog` with `consequence`, high-stakes ones add `confirmPhrase`.
- `undoToast({ message, onUndo, undoLabel?, duration?, onSettle? })`: shared Undo toast for reversible actions (8 second default; settles exactly once with `"undone"`, `"expired"` or `"dismissed"`). `ImageUploader` now uses it.
- `LoginForm` and `MfaForm` give the fields a brief horizontal shake when an attempt fails, so the failure registers for a vendor looking at the keypad. It runs once per failed attempt (a repeated identical failure shakes again), never for a notice or on mount, and is skipped under `prefers-reduced-motion`, where the error text and red border remain.
- `Input` `size` prop: `"default"` (unchanged) or `"lg"` (`h-11 rounded-xl text-base`). Kits can replace their `className="h-11 rounded-xl text-base"` overrides with `size="lg"`. The native numeric `size` attribute is no longer accepted on `Input`; no kit used it. `LoginForm`, `MfaForm`, `ResetPasswordForm` and `SocialLinksFields` use `size="lg"` with identical output.
- `usePolling(tick, {intervalMs, enabled})` hook, ported from qkit: ticks while the tab is visible, pauses when hidden and ticks again on return, never overlaps a pending async tick, and stops when `enabled` is false or on unmount. paykit (`pay-panel.tsx`) and printkit (`setup-step.tsx`) can replace their inline `setInterval` pollers with it; printkit would gain the hidden-tab pause.
- `SearchField`: a `type="search"` `Input` with a leading search icon and a "Clear search" button (44px hit area, shown only when there is text, returns focus to the input; Escape clears too). Controlled or uncontrolled, forwards its ref, hides the native WebKit cancel button. Replaces the hand-rolled search inputs in qkit, loopkit and stockkit.
- `CopyButton`, `downloadBlob` and `DownloadButton`: shared clipboard-copy button with a 2s copied state, a plain blob-download helper, and an export button with a pending state. They replace hand-rolled copies in paykit, loopkit, qkit, printkit and stockkit.

### Changed

- `Toaster` gives toast action buttons a 44px touch target on coarse pointers; desktop size is unchanged.
- `Faq` answers expand and collapse smoothly where the browser supports `::details-content` and `interpolate-size`; others toggle instantly as before; reduced motion turns it off.
- `TooltipProvider` now defaults to `delayDuration={300}` and `skipDelayDuration={300}` (was an instant open), so moving across a toolbar no longer flashes every tooltip; neighbours open instantly while browsing. `Tooltip` reuses an outer `TooltipProvider` when one exists, so its settings and skip delay apply; it only wraps itself in a default provider otherwise. Keyboard focus still opens at once and `InfoTooltip` tap mode is unchanged. Kits whose tests hover and assert a tooltip synchronously may need `findBy` or fake timers when they move their pin.
- `DeltaPill` up state now uses the semantic `bg-success/12 text-success` instead of fixed emerald, with no `dark:` variant. A kit must define `--success` and expose it as the `success` colour (as qkit and printkit do, via `--color-success: var(--success)` in `@theme inline`), otherwise the up pill renders with no tint. paykit, loopkit, stockkit and merqo must add it when they move their pin. The token should give at least 4.5:1 for `text-success` on the 12% tint over the card, in light and dark.
- `ElevatedCard` uses `shadow-sm` instead of `shadow-md`: a quieter soft shadow on `AuthShell`, `StatusCard`, `StatTile` and `Section` (elevated). Border and `rounded-2xl` are unchanged.
- Comments now explain the deliberate literals: the white QR frame in `VendorTelegramSection` and the `Dialog` overlay scrim.
- `ImageUploader` removal now shows an "Image removed" toast with an "Undo" action (8 seconds) and moves focus to the upload trigger. Undo restores the removed value through `onChange`, including a deferred `blob:` preview, which is discarded only when the toast closes, a new image is picked or the component unmounts. The toast needs a sonner `Toaster` (the `Providers` export renders one); without one, removal still works with no undo. Undo is withdrawn if the `value` prop changes elsewhere while the toast is open.
- `LegalDocument` Back button and the `LegalFooterLinks` links now have a 44px tall hit area, an `active:` colour for touch and a focus-visible ring. Text size and position are unchanged; inside `Footer` the links render as before.
- `SegmentedControl` options, the `AccountMenu` trigger, every menu item, sub-menu trigger and Light/Dark/System option now show a pressed state on touch (`active:` colour or opacity, no movement), not only on hover or focus. Transitions are off under `prefers-reduced-motion`. `BackToTop` already had one.
- `StatusBadge` reads as a label: tighter `px-2 py-0.5`, `font-medium`, not selectable, no shadow or hover state; the outline stays. `StatTile` captions sit at `mt-auto`, so captions line up at the bottom of cards in a grid row.

## [0.53.0] - 2026-11-18

### Changed

- `AccountMenu` no longer draws a rule around the top extra link or "Switch products"; rules remain under the identity label, before Theme and before Sign out.
- `StatusBadge`, `TierChip`, `StatTile` labels and `DeltaPill` now use `text-xs` at minimum with no arbitrary size or tracking. Uppercase, mono and heavy weight are dropped; props and variants are unchanged. Labels now render in the case the caller passes (sentence case stays sentence case), so check any label that relied on forced uppercase.
- `DeltaPill` `size` now only changes horizontal padding (`px-1` for `xs`, `px-1.5` for `sm`); text is `text-xs` in both sizes.
- Primitives are operable by touch: `Switch`, `Checkbox` and the `Dialog` close button get a 44px hit area on coarse pointers without changing their desktop size, and `DropdownMenuItem`, `DropdownMenuRadioItem`, `DropdownMenuSubTrigger` and `SelectItem` are at least 44px tall on coarse pointers.
- `SheetContent` opens in 300ms (was 500ms) and closes in 200ms (was 300ms).
- `Sheet`, `Dialog`, `AlertDialog`, `DropdownMenu`, `Popover`, `Tooltip` and `Select` content no longer animate under `prefers-reduced-motion`; they still appear and disappear.
- The `Dialog` and `Sheet` close buttons show their focus ring on `:focus-visible` only, so a mouse or touch press leaves no ring.
- `DashboardNav` burger and `ImageUploader` remove button get a 44px hit area on coarse pointers; `SegmentedControl` `pill` options reach 44px tall on coarse pointers. Desktop size is unchanged. The `ImageUploader` remove button shifts 2px inward on coarse pointers so its hit area is not clipped by the preview box.
- `ImageUploader` thumb trigger text is `text-xs` (was 10px and 9px); the format hint wraps inside the 80px square.
- `AsyncSubmitButton`, `ImageUploader` and `VendorTelegramSection` spinners stay as a static icon under `prefers-reduced-motion`.
- `DashboardTour` turns off driver.js animation and smooth scrolling under `prefers-reduced-motion`, and its replay button drops the hover scale.
- `Faq` plus icon drops its rotate transition under `prefers-reduced-motion`.

## [0.52.0] - 2026-11-18

### Added

- `docs/public-page-rules.md`: the shared rules for the kits' public pages (shape, shadow, hover and focus, motion, threes, copy), linked from each kit's `DESIGN.md`.
- `LoginForm` takes an optional `passwordLabelSlot` (a node, or a function of the current mode) rendered beside the "Password" label, for a kit's password-requirements hint. It sits next to the label, not inside it, so tapping it does not focus the input. Absent, the password row is unchanged.
- `PasswordRequirementsHint` and `PASSWORD_REQUIREMENTS_HINT`: tap-to-show password policy for a `passwordLabelSlot`.
- `weakPasswordMessage` and `errorReasons`: map Supabase `weak_password` reasons to specific copy; server-safe.
- `ResetPasswordForm` takes an optional `passwordLabelSlot`, rendered beside the new-password label only.

### Changed

- `authErrorMessage` returns specific copy for `weak_password` errors (length, character classes, breached) unless overridden, and also classifies "Password should contain at least one character" as `weak_password`.
- `AUTH_ERROR_MESSAGES.weak_password` is now "That password is too weak. Choose a longer, less common one."

## [0.51.0] - 2026-11-17

### Added

- `Footer` takes an optional `faqHref`; when set, a FAQ link renders after About. Off by default so kits without a FAQ page are unchanged.

## [0.50.1] - 2026-11-17

### Fixed

- `Footer` links (About, Terms, Privacy, sign-in) have a 44px minimum touch height at every width, not only on phones, and a visible keyboard focus ring.
- `Footer` reserves `pb-20` below its links so the fixed `BackToTop` button no longer covers the sign-in link (from `sm`) or the wrapped link row (phones) at the end of the page. `BackToTop` is unchanged and stays visible.

## [0.50.0] - 2026-11-17

### Added

- `FaqPage`, `FaqGroup` and `faqJsonLd`: the shared body of a kit's `/faq` page. A title, optional intro, grouped ruled `FaqRows` sections with anchor ids, a `closing` slot for the kit's own contact line, and schema.org `FAQPage` JSON-LD (escaped so a `<` cannot close the script). No nav, footer or client code.

## [0.49.1] - 2026-11-16

### Fixed

- `FaqRows` has an explicit return type so the package builds when a kit installs it as a git dependency (v0.47.0 to v0.49.0 failed in `prepare` with TS2742).

## [0.49.0] - 2026-11-16

### Added

- `@merqo/ui/auth`: `handleAuthConfirm`, `authConfirmForwardUrl`, `readAuthConfirmParams`, `isAuthConfirmType` and `AUTH_CONFIRM_TYPES` for emailed links that carry a `token_hash`. The POST handler verifies with `verifyOtp`, redirects with 303, rejects cross-origin posts (Origin, else Sec-Fetch-Site) and fails to `loginPath?error=link`; the forwarder sends a link to an allowlisted kit origin. `readAuthConfirmParams` and `authConfirmForwardUrl` accept a `URLSearchParams` or a Next `searchParams` object, and a repeated `token_hash` or `type` is invalid.
- `AuthConfirmForm` and `AuthConfirmInvalid`: the no-JavaScript "Continue" page for those links, so a GET never consumes the token.

## [0.48.0] - 2026-11-16

### Fixed

- `Footer`: compact on phones. Under `sm` it is three centred rows (wordmark and tagline, one wrapping row of About, Terms, Privacy and sign-in links with 24px tap targets, copyright) instead of six stacked lines. From `sm` up the layout is unchanged.

## [0.47.0] - 2026-11-16

### Added

- Journey landing pieces, moved from qkit's production landing: `Journey` and `JourneyStep` (section and a copy-plus-stage step, `stageRef` on the stage), `PhoneFrame` (labelled group, `rounded-3xl`, `size` of `"large"` or `"small"`), `PressButton` (44px, colour-only pressed state, defaults to `type="button"`), `FaqRows` and the `FaqRow` type (ruled native `<details>` rows), `ClosingCall` (heading, line, action and aside slots), and `useScrollPlay`, `usePrefersReducedMotion`, `scrollProgress` and `progressToStep` (scroll position as a play head). Only `use-scroll-play` is a client module.
- README: documented `AboutMerqo` (`kitName`, `className`, `children`), which was exported but missing from the component list.
- `ResetPasswordForm`: the "set a new password" form for the emailed recovery link. Controlled `state` (`checking`, `ready`, `expired`, `failed`), password and confirm fields with submit-time length and match validation, `mapError` and `mapErrorObject`, optional `onRetry`, and no page shell.
- `authErrorMessage`, `authErrorKind`, `AUTH_ERROR_MESSAGES` and `AUTH_ERROR_FALLBACKS`: map a Supabase-style auth error to friendly copy without returning raw provider text. Server-safe, with per-kind overrides and per-context fallbacks.
- `LoginForm`: `onPasswordSignUp` may return `{ confirmEmail }` to replace the form with a "Check your email" panel (`confirmEmailTitle`, `confirmEmailBody`) and a 44px "Back to sign in" button that restores the form in sign-in mode with the typed email and fires `onModeChange("signin")`.
- `LoginForm`: callbacks may return `{ error: unknown }`, translated by the new `mapErrorObject(error, context)`. Without it the per-context fallback is shown and nothing from the object is rendered. `mapError` keeps its `(raw: string, context)` signature.
- `LoginForm`: `connectErrorMessage` for throws with no string `code` or `message`.
- `LoginForm`: `emailRequiredMessage`, `onNotice` with `noticeDisplay` (`"inline"` default or `"none"`), `emailPlaceholder`, `passwordPlaceholder`, `modeTogglePrompt` and `defaultEmail`.
- `AuthShell`: `tagline` under the wordmark and `align` (`"start"` default, or `"center"`) for the title block.

### Changed

- Shape now comes from the kit tokens. `Faq` items, `Section` (default surface) and every `PricingLadder` surface use `rounded-lg` instead of `rounded-xl` or `rounded-2xl`, so each kit's `--radius` drives the corners (visibly tighter corners).
- `ElevatedCard`: the literal `rounded-[20px]` and arbitrary two-layer shadow are replaced by the standard `rounded-2xl` and `shadow-md` utilities. Corners are 16px instead of 20px and the shadow is the standard medium shadow; the card keeps its elevation and props.
- `BackToTop`: transitions opacity only (was `transition-all`), no longer slides up when it appears, and gains an `active:` pressed state.

### Fixed

- `Faq`: the summary's missing space (`hiddenitems-start`) is fixed, so the default disclosure marker is hidden in Safari and the row is top-aligned.
- `LoginForm`: a `mapError` that returns an empty string no longer leaves a failed sign-in with no message; the per-context fallback is shown.
- `LoginForm`: tapping "Forgot password?" with an empty email now moves focus to the email field as well as showing the message.

## [0.46.0] - 2026-11-13

### Added

- `PricingLadder` renders a pilot notice above the plans ("Merqo is free during the pilot. These prices apply only if paid plans are introduced, and you'd get at least 30 days' notice first."). Consumers get it by default with no code change; pass `showPilotNotice={false}` to hide it.

### Security

- Dev tooling only: the lockfile now resolves `minimatch` 11.x instead of 10.2.6 (denial of service before 11.0.1). Nothing the kits receive changes.

## [0.45.1] - 2026-11-11

### Fixed

- v0.45.0 failed to build when installed as a git dependency: `toggleVariants` was an inferred `cva()` value, so `tsc` could not name its type in the emitted declarations from pnpm's temp store (TS2742) and `prepare` aborted. It is now a function with an explicit signature, called exactly as before. A test fails if any module exports a value inferred from `cva()`.

## [0.45.0] - 2026-11-11

### Added

- `@merqo/ui/primitives` now exports `AlertDialog`, `Popover`, `Sheet` and `DropdownMenu` (with their parts, including `SheetTrigger`, `SheetClose`, `PopoverAnchor` and a `showCloseButton` prop on `SheetContent` that defaults to true), plus new `Toggle`, `toggleVariants`, `ToggleGroup` (with a `spacing` prop), `ToggleGroupItem` and `Skeleton`. Toggles reach 44px on coarse pointers.
- `FORM_ERROR_CLASS`, the classes `FormError` renders, exported from the package root.
- `EmptyState` takes `size="compact"` for one-line messages inside a list or card, and `role` forwarded to the root. The default rendering is unchanged.
- `merqoNoLocalCopies` also reports kit-local copies of `alert-dialog`, `popover`, `sheet`, `dropdown-menu`, `toggle`, `toggle-group` and `skeleton` (ids of the same names), imports of `FORM_LABEL_CLASS` or `FORM_ERROR_CLASS` from `lib/utils` (`form-classes`), and `error`, `global-error` and `not-found` `.tsx`/`.jsx` files under `src/app/` that do not value-import or re-export `ErrorPage`, `GlobalError` or `NotFound` from the `@merqo/ui` root (`error-page`, `global-error-page`, `not-found-page`; `src/app/dev/` is skipped). `SharedPiece` gains `requiredImport` for the file-must-use-this-export case. Enabling this version reports these copies in every kit until each kit adopts the shared export or adds the id to `allow`.

### Changed

- `SheetContent` close button reaches a 44px hit area on coarse pointers; the icon stays where it was and fine-pointer rendering is unchanged.
- `ToggleGroup` root: the outline shadow now applies to a fused group (`data-[spacing=0]`); the previous selector never matched.
- Close-out sweep: added `knip.json` so `pnpm dlx knip@6.44.2` runs clean, removed four unused parts from the private `src/ui` dropdown-menu and sheet primitives (not part of the public API), and added a README to every `src` folder. No public export changed.

## [0.44.2] - 2026-11-10

### Changed

- Legal copy (terms, privacy, pilot agreement) and the About text now describe Merqo as a personal software project and make charging fees and any future incorporation conditional, since Merqo is a free pilot with no decided business structure. Legal documents bumped to version 2026-11-10, so users are asked to re-accept.

## [0.44.1] - 2026-11-10

### Fixed

- `verifyKitAuth`: a flood of junk tokens naming a real kit slug can no longer lock that kit out of its own API. The per-slug bucket now counts failed attempts only and is checked after the secret, so a valid key always succeeds. It is no longer a guess throttle (that is the per-IP `limit`; rotating IPs are bounded by key entropy): it only caps how many failures per slug reach `logFailure` per window, and over-limit failures log a distinct warning.

## [0.44.0] - 2026-11-08

### Changed (legal)

- Privacy policy retention list now states the periods the kits enforce: paykit failed API sign-in IPs (30 days), printer pairing codes, Telegram connect tokens, payment link tokens and payment screenshots, and the printkit label-job line covers jobs that were never printed. It is part of the `2026-11-08` legal version that 0.43.0 shipped, so `LEGAL_VERSIONS` is unchanged.

### Added

- `merqoNoLocalCopies({allow?})` in `@merqo/ui/eslint`: a flat-config helper (not part of `merqoEslintPreset`) that reports kit-local imports, re-exports and files that copy a piece @merqo/ui now ships, naming the replacement import. Patterns are anchored to the kit folders the copies live in, a file that itself imports from `@merqo/ui` is treated as a wrapper and not reported, and `cn` is flagged only as an import from `lib/utils`. It never flags `@merqo/ui` imports, and the wordmark, FAQ content, tour steps, help centres, guides, per-domain badge maps, legal schedules and the footer, providers, section and money wrappers stay local. `allow` takes a piece id or a path suffix (prefixes and extension ignored, case-insensitive).
- README: the list of pieces `merqoNoLocalCopies` bans with their replacements, and a Wiring note for `DataCollectionNotice` (which customer-facing forms need it, where it goes, an example).

## [0.43.0] - 2026-11-08

### Changed (legal)

- Terms, privacy policy, pilot agreement and `AboutMerqo` no longer say "sole proprietorship, ACRA registration pending". They now say Merqo is not yet registered with ACRA as a business name or incorporated as a company, and that Clarence Lee contracts with you personally until then. The assignment to a future Merqo private limited company is unchanged.
- Terms "Fees and billing": merchants accepted under a founding merchant offer keep their quoted launch price for 12 months from their first paid billing cycle, carried over on assignment to a Merqo company.
- `LEGAL_VERSIONS` for terms, privacy and pilot move to `2026-11-08`, so vendors are asked to re-accept. Kits need a merqo-ui bump to pick this up.

### Added

- `@merqo/ui/primitives`: the shared shadcn primitives (`Button`, `Input`, `Textarea`, `Label`, `Select*`, `Switch`, `Checkbox`, `Badge`, `Dialog*`, `Tabs*`, `Card*`, `Tooltip*`) and `cn`, so the kits can delete their identical local copies. `Button` gains the `xs`, `icon-xs`, `icon-sm` and `icon-lg` sizes, and every size grows to at least 44px on coarse pointers; `Input` and `Select` also reach 44px there. `Badge` gains `ghost`, `link`, `muted` and `success` variants (`gold` stays kit-local: wrap `Badge` locally, since it renders nothing in kits without `--color-gold`). `Input` and `Label` now carry shadcn's dark-mode and disabled-state classes, which `LoginForm`, `MfaForm`, `SocialLinksFields` and `MoneyInput` pick up; `BackButton` and other internal `Button`, `Input` and `SelectTrigger` uses grow to 44px on coarse pointers.
- `DataTable` `pagination` prop ({page, pageSize, onPageChange, labels?}) with touch-sized previous / next controls, `emptyState` now accepts any node, and new `DataTablePager` and `useDataTablePage`.
- `DataTable` empty state is now wrapped in a `<div>` instead of a `<p>` so a node can be passed as `emptyState`; no kit test or CSS relies on the `<p>`.
- `Faq({items, id?, eyebrow?, title?})`: accessible accordion FAQ shell; content stays in the kit.
- `readTourSeen`, `writeTourSeen` (tour-seen core, key passed by the kit) and `TourActions` (back / next / skip / finish controls).
- `ProLock`, `CustomerTelegramConnect` and `feedbackSchema` (nps and message; shared by paykit, printkit, stockkit and merqo).
- `PageHeader` `actions` alias and `{href, label}` `back`; `EmptyState` `primaryAction` and `secondaryAction`.
- `@merqo/ui/admin` (new subpath, server only): `recordAudit` and `recordOpsEvent`, the never-throwing service-role writers for `admin_audit` and `ops_events` that the kits each copied, with the action and kind names as generic parameters.
- `removeStorageObjects`, `removeImagesByUrl`, `replacedImageTarget` and `removeReplacedImage`: best-effort Supabase Storage cleanup over `storagePathFromPublicUrl`. `ownerFolder` is required on the URL-based helpers (`null` opts out when the caller already scoped the paths).
- `@merqo/ui/testing`: `totpCode` and `createAuthenticatedGlobalSetup` (sign in, enrol TOTP through `/mfa`, save the aal2 storage state). `@playwright/test` stays an optional peer.
- `@merqo/ui/security`: `buildSecurityHeaders({isDev, nonce?, supabaseUrl?, vercelEnv?, themeScriptHash?})` (the CSP source lists each kit kept in `security-headers.ts`), `needsNonce(pathname, prefixes?)` with the shared `NONCE_PREFIXES`, and `THEME_SCRIPT_HASH`. `needsNonce` matches whole path segments.
- `@merqo/ui/next` (new subpath, server only): `createProxy({updateSession, noncePrefixes?, supabaseUrl?})` for each kit's `proxy.ts`, `themeProps`, `buildRobots({vercelEnv, indexable?})` and `readPublicEnv({...})`.
- `@merqo/ui/kit-api` (server only, no "use client", not re-exported from the root): shared kit plumbing, replacing copies in the kits.
- `createMerqoClient({secret, baseUrl?, timeoutMs?, development?, fetch?})` with `get(path, query?)` and `post(path, body)` for Merqo's `/api/merqo/*` routes, plus `merqoBaseUrl()`, `merqoUrl()` and `callMerqoRpc()`. Results are typed and never thrown; non-https bases and paths that leave the origin are refused; redirects are refused.
- `postKitCallback({url, secret}, body, {development?, timeoutMs?, fetch?})`: signed kit callback POST. Refuses non-https URLs (and URLs with credentials), allows `http://localhost` only with `development: true`, uses `redirect: "error"`, and never throws.
- `hashApiKey(secret)` and `verifyKitAuth(request, {store, rateLimit?})`: `Bearer <kit_slug>:<secret>` check with a constant-time hash compare. The key table and failure log are an injected `KitKeyStore`; an optional per-IP attempt limit fails closed by default.
- `rateLimit`, `rateLimitStrict`, `rateLimitCheck`, `clientIp`, `digest` and `createMemoryRateLimitStore` over an injected `RateLimitStore`, and the `ActionResult` type with `isActionError`.
- `clientIp(headers, {trustedHeaders?})` reads only the listed headers (default `x-vercel-forwarded-for`; `x-forwarded-for` uses the last hop) and no longer reads `x-real-ip` by default. `verifyKitAuth` accepts `trustedHeaders` and adds a per-slug attempt bucket (`slugLimit`) beside the per-IP one.
- `AuthShell({wordmark?, title, subtitle?, children, footer?, className?})`: the centred sign-in card shared by login, MFA and reset pages. Server-renderable.
- `LoginForm({onPasswordSignIn, onPasswordSignUp?, onGoogleSignIn?, showGoogle?, defaultMode?, onModeChange?, forgotPasswordHref?, onForgotPassword?, LinkComponent?, mapError?, initialError?})`: email and password form with an optional Google button and sign in / create account toggle. Callbacks return an error string, `{notice}` or nothing, or throw; a redirect keeps the form pending with no error flash. Without `mapError` only generic copy is shown, never a provider string. Inputs carry `name`, `aria-invalid` and `aria-describedby`; typing clears the error and overlapping taps run once. No auth library dependency.
- `MfaForm({hasFactor, onEnrol?, onVerify, onCancel?, cancelLabel?, enrolIntro?, mapError?})`: six-digit authenticator code entry with optional enrolment (QR code and manual key) and a sign-out action. Pasted codes with spaces or dashes are normalised, returned strings go through `mapError`, and the QR image renders only for `data:image/` sources.
- `AdminShell({wordmark, tabs, pathname, actions?, badge?, backHref?, backLabel?, LinkComponent?, children?})`: header with a badge (default "Admin") and a horizontally scrolling tab bar whose active tab is the longest matching prefix. No client boundary.
- `Avatar`, `AvatarIdentity` and `initials`: shared identity pieces moved out of `AccountMenu`. The name sits on the right of the avatar, hidden below `sm`; the side is not configurable.
- `AsyncSubmitButton` is now a public export.
- `FORM_LABEL_CLASS` and `FormError` (`role="alert"`, `text-destructive`).
- `StatTile` `card` prop renders the `ElevatedCard` shell.
- `AccountMenu` `tier` prop renders a `TierChip`; `tierBadge` still overrides it.
- `Section` `surface` prop: `"default"` (unchanged), `"elevated"` or `"none"`.
- Shared money helpers: `formatMoney`, `centsToDollarString`, `parseDollarsToCents`, `dollarsToCents`, `MAX_MONEY_CENTS`. Integer SGD cents shown as `S$12.50`; replaces the per-kit `formatPrice`, `formatCents` and money parsers.
- Shared SGT time helpers: `formatDate`, `formatTime`, `formatDateTime`, `formatRelativeTime`, `sgDayKey`, `startOfSgDay`, `SGT_TIME_ZONE`. All output is pinned to Asia/Singapore. Time of day is 12-hour lower-case ("1:30 pm"), unlike the kits' `toLocaleTimeString` output.
- Telegram link helpers: `normalizeTelegramHandle` (also accepts `t.me/x` and `telegram.me/x`), `telegramLink`, `isTelegramLink` (only `https://t.me/...`).
- `@merqo/ui/contracts` now exports the entitlement wire enum (`ENTITLEMENT_TIERS`, `entitlementTierSchema`, `EntitlementTier`) and `ENTITLEMENT_TIER_LABELS`.
- `@merqo/ui/supabase`, `@merqo/ui/supabase/server` and `@merqo/ui/supabase/middleware`: shared browser, server, service-role and session-refresh client factories, plus `readAllRows`, `readAllRowsResult` and `listAllUsers` with tested pagination. `@supabase/ssr` and `@supabase/supabase-js` are optional peer dependencies.
- `@merqo/ui/auth`: `handleAuthCallback` (code exchange, open-redirect-safe `next`, optional next cookie, post-sign-in hook and recovery routing) and `checkLegalAcceptance` (5-minute cache that fails open only when the cache write fails).
- `ErrorPage`, `GlobalError` and `NotFound`: shared `app/error.tsx`, `app/global-error.tsx` and `app/not-found.tsx` bodies with title, description and action slots. `GlobalError` takes its colours as a required `colors` prop. `NotFound` takes `LinkComponent`.
- `brandIcon`, `ICON_SIZE` and `APPLE_ICON_SIZE`: the favicon and apple-touch tile, colours and monogram supplied by the kit.
- `kitMetadata(kitName, overrides?)`: Next `Metadata` with the `%s | <kit>` title template.
- `ThemeProvider`, `Toaster` and `Providers`: next-themes (with the family `themeProps`) and a theme-aware sonner toaster. New peer dependency `sonner` (`>=1.7.1 <3`).
- `Wordmark` shell with `size`, `href` and `LinkComponent`; the kit supplies the letters and accent classes.
- `LegalPage` and `legalPageMetadata`: wrapper for the terms and privacy pages around `LegalDocument`.
- `AcceptTermsPage` and `AcceptTermsForm`: the accept-updated-terms page and form over `TermsAcceptanceCheckbox`, with a submit `action` prop.

### Changed

- `merqoBaseUrl(env?)` takes `Readonly<Record<string, string | undefined>>`, so `merqoBaseUrl(process.env)` type-checks in a Next app whose `global.d.ts` augments `ProcessEnv`.
- `StatCard` is deprecated in favour of `<StatTile card />` and now delegates to it.
- `HelpSheet` and `FeedbackSheet` share a private sheet shell; behaviour is unchanged.
- `useMoneyField`/`MoneyInput`, `formatCatalogPrice` and `VendorTelegramSection` now use the shared helpers. Money input parsing is stricter: exponent and hex forms such as `1e3` are rejected, and rounding uses the decimal digits (`1.005` is 101 cents).
- `formatCatalogPrice` now adds thousands separators (`S$1,600` where it used to print `S$1600`).
- `tierLabel("paid")` now returns "Pro" (was "Paid"), matching the entitlement wire enum.

## [0.42.1] - 2026-11-06

### Fixed

- v0.42.0 could not be installed from git: the `buttonVariants` declaration emit failed with TS2742 when pnpm prepared the package. It now has an explicit type.
- Radix and `next-themes` are now peer dependencies (`radix-ui` ^1.4.3, `next-themes` ^0.4.6) instead of bundled dependencies, so a kit no longer installs a second Radix copy with its own DismissableLayer stack (a shared dialog opened from a kit menu left `body` with pointer-events: none). Kits must provide `radix-ui` themselves. All @radix-ui/react-* imports now come from the `radix-ui` umbrella.

## [0.42.0] - 2026-11-06

### Added

- `PageHeader({eyebrow?, title, description?, children?, action?, back?, responsive?, className, ...rest})`: eyebrow, display-font h1, muted line (`description`, or `children`), right-aligned `action` and a `back` slot above. Replaces the five kit-local copies.
- `SegmentedControl<T>({ariaLabel, options, value, onChange, size?, variant?, className?, optionClassName?})` and `SegmentedOption`: a radiogroup with roving tabindex and arrow/Home/End keys. Options may carry `disabled` and `ariaLabel`; `value` may be `null`. `variant="track"` (default) is qkit's bordered pill row, `"pill"` the bordered-button grid.
- `StatCard`: `StatTile` inside the `ElevatedCard` shell. Takes every `StatTile` prop, plus `icon`, `featured` and a card-level `className`.
- `ConfirmDialog` (backed by a new private `AlertDialog` primitive in `src/ui/`): `trigger`, `title`, `description`, `confirmLabel`, `cancelLabel?`, `pendingLabel?`, `variant?`, `onConfirm`, optional controlled `open`/`onOpenChange`. Stays open and busy while `onConfirm` runs, shows the thrown message inline and stays open on failure, closes on success. No toast dependency.
- `EmptyState({icon?, title, description?, children?, actions?, className})`.
- `TierChip({tier, className?})`: the plan badge for `AccountMenu`'s `tierBadge` slot, labelled with `tierLabel`.

### Changed

- `tierLabel` now lives in a directive-free `tier-label` module (still exported from the package root), so Server Components can call it; `TierChip` uses it.
- `FeedbackSheet` and `HelpSheet` now use `SegmentedControl variant="pill"`. `PillRadioGroup` was never exported and is removed; its tests moved to `SegmentedControl`. Rendering is unchanged.

## [0.41.0] - 2026-11-04

### Added

- `AccountMenu` `extraLink` accepts an optional `icon` component (rendered at `size-4`, like the other items) and `placement: "top"` to show the link first in the menu, above Switch products and Profile. Without them the output is unchanged.
- `tierLabel(tier)`: maps a raw plan tier (`free`, `starter`, `pro`, `qkit`; case-insensitive) to its display label, capitalising unknown values. `AccountMenu` now renders `Plan · {tierLabel(vendor.tier)}`, so kits may pass raw tiers or labels.

## [0.40.0] - 2026-11-04

### Removed

- `PlanComparisonTable` and its `PlanComparisonTableProps`, `PlanComparisonTier` and `PlanComparisonRow` types. Breaking for any consumer; plan pages should render `PricingLadder` from `fetchPlanCatalog` instead.

## [0.39.0] - 2026-11-04

### Added

- `PricingLadder`: renders a plan catalog as a ladder of plan cards with a highlighted recommended plan and a separate Event Pass section. Server-renderable; all prices come from the catalog.
- `fetchPlanCatalog(baseUrl, init?)`: fetches and validates merqo's public `/api/plans`, resolving to `null` on any failure. Also exports `formatCatalogPrice`, `planCatalogSchema` and the `PlanCatalog`, `CatalogPlan` and `EventPass` types.

### Removed

- `PricingForm` and its `PricingFormProps`, `PricingFormInitial` and `PricingFieldConfig` types. Breaking for any consumer; plan pages should render `PricingLadder` from `fetchPlanCatalog` instead.

## [0.38.0] - 2026-11-03

### Added

- `DashboardNav`: optional `collapseBelow?: "sm" | "md" | "lg" | "xl"` (default `"sm"`, unchanged behaviour) picks the breakpoint at and above which links render inline instead of in the burger menu, for consoles with many links.

## [0.37.0] - 2026-11-03

### Security

- `VendorTelegramSection`: the QR markup is rendered inside an `<img>` data URI instead of being injected into the DOM, so script or handlers in it cannot run.
- `VendorTelegramSection`: the connect deep link must be `https://t.me/...` (no userinfo or port); anything else is reported through `onError` and no link or QR is shown.
- Repo: gitleaks and `pnpm audit` workflow and Dependabot security updates. CodeQL runs through the repo's default setup.

## [0.36.0] - 2026-11-02

### Changed

- `AboutMerqo`: describes qkit as piloting with a few vendors and loopkit, paykit and stockkit as in build (built, not yet tried with vendors), instead of presenting them as existing products.

## [0.35.0] - 2026-10-24

### Added

- `@merqo/ui/eslint`: `merqoEslintPreset`, the shared lint rules for comment hygiene, code-smell limits, the colour-token ban and the em dash rule. Optional peers: `eslint`, `eslint-plugin-sonarjs`, `@eslint-community/eslint-plugin-eslint-comments`.
- `@merqo/ui/security`: `buildCsp`, `withNonceCsp`, `createNonce` and `robotsHeaderFor` for a nonce Content-Security-Policy and a non-production `noindex` header.
- `@merqo/ui/contracts`: the Zod 4 `vendorActivityPayloadSchema` with optional `incidents` and `recent`, plus `INCIDENT_KINDS`. Optional peer: `zod`.
- `@merqo/ui/testing`: `renderSmoke`, a signed-in render smoke helper for Playwright. Optional peer: `@playwright/test`.
- `ImageUploader` takes `previewAlt` for the preview image.

### Changed

- `ImageUploader` preview images now carry the alt text "Uploaded image preview" instead of an empty one.
- `DashboardNav`: the mobile tap-away scrim is a `<button>` named "Close navigation menu" (out of the tab order) instead of a clickable `div`.
- `zod` moves from `dependencies` to dev and optional peer, since only `@merqo/ui/contracts` uses it.

## [0.34.3] - 2026-10-24

### Security

- Pinned `zod` to `4.6.6` (GHSA-mrhx-c7xc-m3w5, memory exhaustion on oversized constrained collections). No code change: the library already uses the Zod 4 API.

- Dev tooling: `vitest` and `@vitest/coverage-v8` to `4.1.12` (`@vitest/mocker` GHSA-qxg6-89mg-rqv8, GHSA-xp26-3454-mjgp), `vite` pinned to `8.3.5` (GHSA-587h-7wmj-h5pm and five more), `undici` forced to `>=8.12.2` through `pnpm-workspace.yaml` overrides (via `jsdom`).

## [0.34.2] - 2026-10-18

### Fixed

- Signing out from `AccountMenu` with a server action that ends in `redirect("/login")` no longer flashes a "NEXT_REDIRECT" error under the button or calls `onError`. Next.js implements `redirect()` by throwing, and `useAsyncAction` recorded that throw as a failure. It now treats a redirect as navigation: `pending` stays true, so the item keeps reading "Signing out…", `error` stays null, and `run()` still rejects with the redirect. `FeedbackSheet`, `HelpSheet`, `PricingForm` and `VendorTelegramSection` skip `onError` for a redirect too.

### Added

- `isRedirectError(error)`: true for the error Next.js `redirect()` throws, matched by its `digest` without importing Next.js.

## [0.34.0] - 2026-10-16

### Added

- `DataCollectionNotice` takes `phoneOptional`. Set it on a form whose phone field can be left blank and the line reads "We use your name, and your phone number if you give one, to {purpose}." instead of claiming a phone number the customer may not have given. The default wording is unchanged.

## [0.33.0] - 2026-10-15

### Added

- `DataCollectionNotice`: a one-line notice to render beside a customer-facing phone and name field, stating the purpose and linking to the Privacy Policy. Display only, no consent record. Lets each kit meet the PDPA Notification Obligation with the same wording.

## [0.32.3] - 2026-10-11

### Fixed

- A long `InfoTooltip` or `Section` tooltip no longer runs off a phone screen. The default-mode tooltip had no maximum width, so its text stayed on one line (1,271px for a 229-character sentence on the merqo dashboard). It now wraps at 20rem, or at the viewport width on a narrower screen.
- Importing this package in Node no longer loads the whole Simple Icons set. `social-icons` imported three brand icons from the `@icons-pack/react-simple-icons` barrel, which re-exports about 3,400 icon modules; it now imports one file per icon. A cold import of `dist/index.js` on a slow Windows checkout drops from 15 to 22 s to about 4 s, which every kit test that imports `@merqo/ui` was paying.

## [0.32.2] - 2026-10-11

### Changed

- `InfoTooltip`, and so every `Section` title tooltip, takes taps through a transparent 44px box on touch devices. The icon is still drawn at 16px and nothing moves in the layout. The peer range for `tailwindcss` is now `^4.1.0`, for the `pointer-coarse` variant.

### Fixed

- `pnpm test:coverage` no longer times out on slow Windows checkouts: the built-exports test gives its fresh Node process 120 s instead of 30 s.

## [0.32.1] - 2026-10-10

### Fixed

- Section title tooltips, and every other InfoTooltip left on the default `trigger="hover"`, now also open on tap, so phone and tablet users can read them. Hover and keyboard focus still open them; a second tap, a tap elsewhere or Escape closes them. `trigger="tap"` is unchanged.

### Added

- Allow StatTile callers to preserve label typography and container spacing.

- Allow compatible trigger, icon and content styling when composing InfoTooltip in touch interfaces.
