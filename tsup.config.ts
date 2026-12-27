import { readFileSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "tsup";

const mdLoader = (options: { loader?: Record<string, string> }) => {
  options.loader = {
    ...options.loader,
    ".md": "text",
  };
};

// Every module `src/index.ts` re-exports gets its own tsup entry. `index`
// itself is deliberately NOT built by tsup -- see scripts/build-index.mjs.
const ENTRIES = {
  "about-merqo": "src/about-merqo.tsx",
  "account-menu": "src/account-menu.tsx",
  "use-festival": "src/use-festival.ts",
  "festive-calendar": "src/festive-calendar.ts",
  "festive-strip": "src/festive-strip.tsx",
  "festive-backdrop": "src/festive-backdrop.tsx",
  "festive-login-decoration": "src/festive-login-decoration.tsx",
  "festive-motif": "src/festive-motif.tsx",
  "app-link-provider": "src/app-link-provider.tsx",
  "async-submit-button": "src/async-submit-button.tsx",
  "copy-button": "src/copy-button.tsx",
  "screen-size-control": "src/screen-size-control.tsx",
  "use-screen-scale": "src/use-screen-scale.ts",
  typography: "src/typography.ts",
  "live-region": "src/live-region.tsx",
  csv: "src/csv.ts",
  "stored-value": "src/stored-value.ts",
  "use-media-query": "src/use-media-query.ts",
  download: "src/download.ts",
  "download-button": "src/download-button.tsx",
  "audit-log-table": "src/audit-log-table.tsx",
  "admin-shell": "src/admin-shell.tsx",
  "admin-tab-strip": "src/admin-tab-strip.tsx",
  "admin-action-dialog": "src/admin-action-dialog.tsx",
  "admin-manifest": "src/admin-manifest.ts",
  "admin-list-params": "src/admin-list-params.ts",
  "admin-audit-entry": "src/admin-audit-entry.ts",
  "admin-page-parts": "src/admin-page-parts.tsx",
  "admin-vendor-list": "src/admin-vendor-list.tsx",
  "admin-vendor-page": "src/admin-vendor-page.tsx",
  "admin-activity-page": "src/admin-activity-page.tsx",
  "admin-overview": "src/admin-overview.tsx",
  "admin-page-skeletons": "src/admin-page-skeletons.tsx",
  "auth-shell": "src/auth-shell.tsx",
  "auth-confirm-form": "src/auth-confirm-form.tsx",
  "login-form": "src/login-form.tsx",
  "reset-password-form": "src/reset-password-form.tsx",
  "auth-error-message": "src/auth-error-message.ts",
  "mfa-form": "src/mfa-form.tsx",
  avatar: "src/avatar.tsx",
  "form-field": "src/form-field.tsx",
  "back-button": "src/back-button.tsx",
  "search-field": "src/search-field.tsx",
  "back-to-top": "src/back-to-top.tsx",
  "dashboard-nav": "src/dashboard-nav.tsx",
  "page-container": "src/page-container.tsx",
  "page-width-guard": "src/page-width-guard.ts",
  "dashboard-tour": "src/dashboard-tour.tsx",
  "dashboard-tours": "src/dashboard-tours.tsx",
  "data-collection-notice": "src/data-collection-notice.tsx",
  "data-table": "src/data-table.tsx",
  "data-table-pager": "src/data-table-pager.tsx",
  "data-table-scroll": "src/data-table-scroll.tsx",
  faq: "src/faq.tsx",
  journey: "src/journey.tsx",
  "phone-frame": "src/phone-frame.tsx",
  "device-story": "src/device-story.tsx",
  cue: "src/cue.tsx",
  "use-story-layout": "src/use-story-layout.ts",
  "tablet-frame": "src/tablet-frame.tsx",
  "press-button": "src/press-button.tsx",
  "faq-rows": "src/faq-rows.tsx",
  "faq-page": "src/faq-page.tsx",
  "closing-call": "src/closing-call.tsx",
  "use-scroll-play": "src/use-scroll-play.ts",
  "tour-seen": "src/tour-seen.ts",
  "tour-actions": "src/tour-actions.tsx",
  "pro-lock": "src/pro-lock.tsx",
  stepper: "src/stepper.tsx",
  "sticky-action-bar": "src/sticky-action-bar.tsx",
  "pro-teaser": "src/pro-teaser.tsx",
  "choice-tile": "src/choice-tile.tsx",
  "toggle-row": "src/toggle-row.tsx",
  "color-picker": "src/color-picker.tsx",
  "customer-telegram-connect": "src/customer-telegram-connect.tsx",
  "feedback-schema": "src/feedback-schema.ts",
  "elevated-card": "src/elevated-card.tsx",
  "feedback-sheet": "src/feedback-sheet.tsx",
  footer: "src/footer.tsx",
  "google-mark": "src/google-mark.tsx",
  "help-sheet": "src/help-sheet.tsx",
  "image-resize": "src/image-resize.ts",
  "image-uploader": "src/image-uploader.tsx",
  "info-tooltip": "src/info-tooltip.tsx",
  "kit-family": "src/kit-family.ts",
  "landing-nav": "src/landing-nav.tsx",
  "landing-account-nav": "src/landing-account-nav.tsx",
  "nav-user": "src/nav-user.ts",
  "legal-acceptance-checkbox": "src/legal-acceptance-checkbox.tsx",
  "legal-document": "src/legal-document.tsx",
  "legal-back-button": "src/legal-back-button.tsx",
  "legal-footer-links": "src/legal-footer-links.tsx",
  "money-input": "src/money-input.tsx",
  "money-display": "src/money-display.tsx",
  timestamp: "src/timestamp.tsx",
  "timestamp-relative": "src/timestamp-relative.tsx",
  "password-requirements-hint": "src/password-requirements-hint.tsx",
  "pending-image": "src/pending-image.ts",
  "plan-catalog": "src/plan-catalog.ts",
  money: "src/money.ts",
  time: "src/time.ts",
  "telegram-link": "src/telegram-link.ts",
  "pricing-ladder": "src/pricing-ladder.tsx",
  "founders-spots": "src/founders-spots.tsx",
  "paywall-sections": "src/paywall-sections.tsx",
  qr: "src/qr.ts",
  "redirect-error": "src/redirect-error.ts",
  "safe-redirect": "src/safe-redirect.ts",
  section: "src/section.tsx",
  "social-icons": "src/social-icons.tsx",
  skeletons: "src/skeletons.tsx",
  "skeleton-reveal": "src/skeleton-reveal.tsx",
  "social-links-fields": "src/social-links-fields.tsx",
  "social-links-row": "src/social-links-row.tsx",
  "stat-card": "src/stat-card.tsx",
  "stat-tile": "src/stat-tile.tsx",
  "trend-chart": "src/trend-chart.tsx",
  "tier-chip": "src/tier-chip.tsx",
  "tier-label": "src/tier-label.ts",
  "segmented-control": "src/segmented-control.tsx",
  "page-header": "src/page-header.tsx",
  "empty-state": "src/empty-state.tsx",
  "confirm-dialog": "src/confirm-dialog.tsx",
  "status-badge": "src/status-badge.tsx",
  "storage-path": "src/storage-path.ts",
  "storage-remove": "src/storage-remove.ts",
  "two-column-sections": "src/two-column-sections.tsx",
  "use-async-action": "src/use-async-action.ts",
  "use-money-field": "src/use-money-field.ts",
  "use-polling": "src/use-polling.ts",
  "use-leave-guard": "src/use-leave-guard.ts",
  "vendor-telegram-section": "src/vendor-telegram-section.tsx",
  "weak-password-message": "src/weak-password-message.ts",
  "error-page": "src/error-page.tsx",
  "not-found-page": "src/not-found-page.tsx",
  "brand-icon": "src/brand-icon.tsx",
  "kit-metadata": "src/kit-metadata.ts",
  providers: "src/providers.tsx",
  "undo-toast": "src/undo-toast.ts",
  wordmark: "src/wordmark.tsx",
  "legal-page": "src/legal-page.tsx",
  "accept-terms": "src/accept-terms.tsx",
  // Public @merqo/ui/primitives surface. dist/primitives.js is written by
  // scripts/build-index.mjs and re-exports these per-module files.
  "lib/utils": "src/lib/utils.ts",
  "ui/alert": "src/ui/alert.tsx",
  "ui/alert-dialog": "src/ui/alert-dialog.tsx",
  "ui/badge": "src/ui/badge.tsx",
  "ui/button": "src/ui/button.tsx",
  "ui/card": "src/ui/card.tsx",
  "ui/checkbox": "src/ui/checkbox.tsx",
  "ui/command": "src/ui/command.tsx",
  "ui/dialog": "src/ui/dialog.tsx",
  "ui/dropdown-menu": "src/ui/dropdown-menu.tsx",
  "ui/empty": "src/ui/empty.tsx",
  "ui/input": "src/ui/input.tsx",
  "ui/item": "src/ui/item.tsx",
  "ui/label": "src/ui/label.tsx",
  "ui/popover": "src/ui/popover.tsx",
  "ui/radio-group": "src/ui/radio-group.tsx",
  "ui/select": "src/ui/select.tsx",
  "ui/sheet": "src/ui/sheet.tsx",
  "ui/skeleton": "src/ui/skeleton.tsx",
  "ui/spinner": "src/ui/spinner.tsx",
  "ui/switch": "src/ui/switch.tsx",
  "ui/tabs": "src/ui/tabs.tsx",
  "ui/textarea": "src/ui/textarea.tsx",
  "ui/toggle": "src/ui/toggle.tsx",
  "ui/toggle-group": "src/ui/toggle-group.tsx",
  "ui/tooltip": "src/ui/tooltip.tsx",
};

const posix = (file: string) => file.replace(/\\/g, "/");

// With `splitting: true` esbuild hoists a module imported by several entries
// into a shared chunk, and a chunk has no "use client" directive. A server
// module importing a client module (LegalDocument -> its Back button) would
// then reach the client code through a directive-less chunk, which a React
// Server Component renderer treats as server code. Keeping that import a real
// import of the client module's own entry file makes the boundary the renderer
// sees match the source.
//
// Limitation: only an importer that is itself an ENTRIES source is rewritten,
// and only toward another ENTRIES source. Today the one client source outside
// ENTRIES is src/sheet-shell.tsx, reached only through client entries
// (feedback-sheet, help-sheet), so nothing server-side passes through it.
const hasDirective = (source: string) => {
  let rest = source.charCodeAt(0) === 0xfeff ? source.slice(1) : source;
  for (;;) {
    rest = rest.trimStart();
    let closer: string | null = null;
    if (rest.startsWith("//")) closer = "\n";
    else if (rest.startsWith("/*")) closer = "*/";
    if (closer === null) break;
    const end = rest.indexOf(closer);
    rest = end === -1 ? "" : rest.slice(end + closer.length);
  }
  return rest.startsWith('"use client"') || rest.startsWith("'use client'");
};

const clientBoundaryPlugin = {
  name: "client-boundary",
  setup(build: {
    onResolve: (
      options: { filter: RegExp },
      callback: (args: {
        path: string;
        importer: string;
      }) => { path: string; external: true } | undefined,
    ) => void;
  }) {
    const nameBySource = new Map(
      Object.entries(ENTRIES).map(([name, source]) => [posix(path.resolve(source)), name]),
    );
    build.onResolve({ filter: /^\.\.?\// }, ({ path: request, importer }) => {
      const importerName = nameBySource.get(posix(importer));
      if (importerName === undefined) return undefined;
      const base = posix(path.resolve(path.dirname(importer), request));
      const file = [`${base}.tsx`, `${base}.ts`, base].find((candidate) =>
        nameBySource.has(candidate),
      );
      const name = file === undefined ? undefined : nameBySource.get(file);
      if (file === undefined || name === undefined || name === importerName) return undefined;
      // `data-table` has no directive but keeps its own file when another entry
      // imports it, so its published module is not reduced to a chunk re-export.
      if (name !== "data-table" && !hasDirective(readFileSync(file, "utf-8"))) return undefined;
      const relative = path.posix.relative(path.posix.dirname(`/${importerName}`), `/${name}.js`);
      return { path: relative.startsWith(".") ? relative : `./${relative}`, external: true };
    });
  },
};

export default defineConfig([
  {
    entry: ENTRIES,
    format: ["esm"],
    // Declarations are emitted separately by `tsc -p tsconfig.build.json`
    // (plain per-file emit, not rollup-plugin-dts bundling) — see the `build`
    // script. rollup-plugin-dts's single-file bundling was silently producing
    // a near-empty dist/index.d.ts (bare unresolved re-exports, no inlined
    // types) on Linux CI runners while working fine on Windows with the
    // identical tsup/typescript versions; every @merqo/ui consumer type
    // silently degraded to `any`. Root cause not fully isolated (suspected
    // rollup-plugin-dts module-resolution difference under pnpm's Linux
    // git-dependency temp checkout), but tsc's own declaration emission is
    // the more deterministic, cross-platform path — same tool as `typecheck`.
    dts: false,
    clean: true,
    external: ["react", "react-dom", "driver.js", "driver.js/*"],
    // Each module's own entry file carries (or correctly omits) its real
    // "use client" directive, and dist/index.js re-exports from those entry
    // files -- so the module the server imports is always directive-correct.
    // Shared chunks below that boundary need no directive of their own.
    // Replaces a package-wide banner. See qkit's docs/meta/2026-09-18 AAR.
    splitting: true,
    esbuildOptions: mdLoader,
    esbuildPlugins: [clientBoundaryPlugin],
  },
  {
    // Preserve the public @merqo/ui/legal entry alongside per-module UI exports.
    entry: { legal: "src/legal.ts" },
    format: ["esm"],
    dts: false,
    clean: false,
    esbuildOptions: mdLoader,
  },
  {
    // Non-React subpath entries: lint preset, CSP builder, contracts, smoke helper.
    entry: {
      eslint: "src/eslint/index.ts",
      security: "src/security/index.ts",
      next: "src/next/index.ts",
      supabase: "src/supabase/index.ts",
      "supabase-server": "src/supabase/server.ts",
      "supabase-middleware": "src/supabase/middleware.ts",
      auth: "src/auth/index.ts",
      contracts: "src/contracts/vendor-activity.ts",
      testing: "src/testing/index.ts",
      admin: "src/admin/index.ts",
      "kit-api": "src/kit-api/index.ts",
    },
    format: ["esm"],
    dts: false,
    clean: false,
  },
]);
