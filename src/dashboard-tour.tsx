"use client";

import * as React from "react";
import { CircleHelp } from "lucide-react";

import { cn } from "./lib/utils";
import { FOCUS_RING } from "./recipes";

export interface TourStep {
  /** CSS selector for the element this step highlights. */
  element: string;
  title: string;
  description: string;
}

export interface DashboardTourProps {
  /** A plain array, OR a lazy resolver function for kits that need
   *  SSR-safe mobile-vs-desktop splitting — called only at tour-start
   *  time (mirrors every kit's own lazy `window.matchMedia` resolution),
   *  never during render, so a function-form value stays SSR-safe. */
  steps: TourStep[] | (() => TourStep[]);
  /** Whether this user has completed the tour before. Only the value at
   *  first render is read — this matches every kit's own mount-only
   *  `useEffect(..., [])`, which also latches `seen` at mount. */
  seen: boolean;
  /** Fires once, immediately when an unseen user's tour auto-starts —
   *  NEVER on replay, NEVER on completion. This is a deliberate correction
   *  of this component's original "stamp on destroy" design, which would
   *  have reintroduced a bug every kit already fixed in production: a
   *  vendor who refreshed mid-tour (or before finishing it) never got
   *  tour_seen_at stamped server-side under the old design, so the
   *  auto-run tour kept re-running on every dashboard load until it was
   *  completed in one sitting without interruption. */
  onFirstSeen: () => Promise<void>;
  /** Whether the CURRENT route is the tour's home route. Used both to gate
   *  auto-start and to resume a pending cross-page replay once navigation
   *  completes. */
  isHomeRoute: boolean;
  /** Navigates to the tour's home route when replay is clicked from
   *  elsewhere (the caller's own router — e.g. `() => router.push("/dashboard")`).
   *  This package has no Next.js/router dependency, so navigation itself
   *  is always the caller's responsibility. */
  navigateHome: () => void;
  /**
   * CSS scope class used to key the injected `<style>` block's dedup guard
   * (see `ensureScopedStyles`) — NOT a branding hook. `popoverCss()` themes
   * entirely via CSS vars (`--popover`, `--primary`, etc.), so nothing
   * kit-specific actually flows through this class; every kit renders
   * identically styled popovers regardless of what it's set to. Optional —
   * defaults to a package-internal constant. Only pass your own value if
   * you need multiple distinct `DashboardTour` instances mounted in the
   * same document to each get their own dedup-guarded style rule (they
   * don't need visually distinct rules, since there's nothing kit-specific
   * to vary — see above).
   */
  scopeClassName?: string;
  /** Fires exactly once whenever a tour run ends: completed, closed by the
   *  user, replaced by a replay starting a new run, or torn down on unmount.
   *  A run that never reached driver.js (stale or unmounted during the lazy
   *  import) does not fire. Lets a consumer drop whatever it set up while the
   *  overlay was live, such as a `body.driver-active` observer. */
  onDestroyed?: () => void;
}

// Stable default used when a caller omits `scopeClassName`. See the prop's
// doc comment above: this only needs to be unique enough to key the
// style-tag dedup guard, not brand-specific.
const DEFAULT_SCOPE_CLASS_NAME = "merqo-ui-tour";

interface DriverInstance {
  drive: () => void;
  destroy: () => void;
}

// One driver.js config shared by every kit, so the tour behaves the same everywhere.
function buildDriverConfig(
  steps: TourStep[],
  scopeClassName: string,
  onDestroyed: () => void,
) {
  const reduced =
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
  return {
    animate: !reduced,
    smoothScroll: !reduced,
    showProgress: true,
    allowClose: true,
    overlayOpacity: 0.6,
    nextBtnText: "Next",
    prevBtnText: "Back",
    doneBtnText: "Done",
    popoverClass: cn("tour-popover", scopeClassName),
    steps: steps.map((step) => ({
      element: step.element,
      popover: { title: step.title, description: step.description },
    })),
    onDestroyed,
  };
}

const STYLE_ELEMENT_ID = "merqo-tour-styles";

// One shared block per scope class, appended (not replaced) so multiple
// kit-branded tours mounted in the same document each keep their own rule.
function popoverCss(scopeClassName: string): string {
  return `
.driver-popover.${scopeClassName} {
  background: var(--popover);
  color: var(--popover-foreground);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  /* Tailwind's shadow-lg token, so the tour card matches every other floating
     layer and a kit can override it. Tailwind emits --shadow-lg because the
     primitives use shadow-lg. The fallback is none, not a shadow, because this
     package may not ship colour literals. */
  box-shadow: var(--shadow-lg, none);
  font-family: var(--font-sans);
  max-width: 320px;
}
.driver-popover.${scopeClassName} .driver-popover-title {
  font-family: var(--font-display, var(--font-sans));
  font-size: 1rem;
  font-weight: 600;
  color: var(--foreground);
}
.driver-popover.${scopeClassName} .driver-popover-description {
  color: var(--muted-foreground);
  font-size: 0.875rem;
  line-height: 1.4;
}
.driver-popover.${scopeClassName} .driver-popover-progress-text {
  color: var(--muted-foreground);
  font-family: var(--font-mono);
  font-size: 0.75rem;
}
.driver-popover.${scopeClassName} .driver-popover-close-btn {
  color: var(--muted-foreground);
  transition: color 0.15s ease;
}
.driver-popover.${scopeClassName} .driver-popover-close-btn:hover {
  color: var(--foreground);
}
.driver-popover.${scopeClassName} .driver-popover-prev-btn,
.driver-popover.${scopeClassName} .driver-popover-next-btn {
  text-shadow: none;
  border-radius: var(--radius-md);
  border: 1px solid var(--border);
  background: var(--card);
  color: var(--foreground);
  font-size: 0.875rem;
  font-weight: 500;
  padding: 0.3rem 0.7rem;
  transition: background 0.15s ease;
}
.driver-popover.${scopeClassName} .driver-popover-prev-btn:hover,
.driver-popover.${scopeClassName} .driver-popover-next-btn:hover {
  background: var(--muted);
}
.driver-popover.${scopeClassName} .driver-popover-next-btn {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--primary-foreground);
}
.driver-popover.${scopeClassName} .driver-popover-next-btn:hover {
  background: var(--primary);
  opacity: 0.9;
}
.driver-popover.${scopeClassName} .driver-popover-arrow-side-left {
  border-left-color: var(--popover);
}
.driver-popover.${scopeClassName} .driver-popover-arrow-side-right {
  border-right-color: var(--popover);
}
.driver-popover.${scopeClassName} .driver-popover-arrow-side-top {
  border-top-color: var(--popover);
}
.driver-popover.${scopeClassName} .driver-popover-arrow-side-bottom {
  border-bottom-color: var(--popover);
}
`;
}

function ensureScopedStyles(scopeClassName: string) {
  let styleEl = document.getElementById(
    STYLE_ELEMENT_ID,
  ) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = STYLE_ELEMENT_ID;
    document.head.appendChild(styleEl);
  }
  // Match the FULL scoped selector, not the bare `.${scopeClassName} {` —
  // the bare form false-positives whenever one scope's class name happens
  // to be a substring of an internal driver.js class already present in the
  // injected block (e.g. a scope literally named "driver-popover-title"
  // would never get its own rule, since that string already appears inside
  // the CSS for ANY scope).
  if (!styleEl.textContent?.includes(`.driver-popover.${scopeClassName} {`)) {
    styleEl.textContent =
      (styleEl.textContent ?? "") + popoverCss(scopeClassName);
  }
}

function runTourTask(task: () => Promise<void>) {
  try {
    task().catch((error: unknown) =>
      console.error("Onboarding tour failed", error),
    );
  } catch (error) {
    console.error("Onboarding tour failed", error);
  }
}

export function DashboardTour({
  steps,
  seen,
  onFirstSeen,
  isHomeRoute,
  navigateHome,
  scopeClassName = DEFAULT_SCOPE_CLASS_NAME,
  onDestroyed,
}: DashboardTourProps) {
  // Read through a ref so a consumer's inline callback never changes
  // `start`'s identity.
  const onDestroyedRef = React.useRef(onDestroyed);
  React.useEffect(() => {
    onDestroyedRef.current = onDestroyed;
  }, [onDestroyed]);
  const driverRef = React.useRef<DriverInstance | null>(null);
  const seenAtMountRef = React.useRef(seen);
  // Set when replay is tapped from another page; resumed once `isHomeRoute`
  // flips true (i.e. the caller's own navigation has actually landed).
  const pendingReplayRef = React.useRef(false);
  const unmountedRef = React.useRef(false);
  // Bumped on every start() call so a stale, superseded async build (an
  // earlier start() call whose lazy import was still pending when a newer
  // one began) never overwrites a newer instance or gets driven at all.
  const buildTokenRef = React.useRef(0);

  const start = React.useCallback(async () => {
    // Re-entrancy protection: destroy any live instance before building a
    // new one, rather than a `disabled` button attribute — matches every
    // kit's own `start()` shape exactly.
    driverRef.current?.destroy();
    driverRef.current = null;

    const token = ++buildTokenRef.current;
    const resolvedSteps = typeof steps === "function" ? steps() : steps;

    // driver.js (+ its base stylesheet) are loaded lazily, in the same
    // async boundary, so this package never ships the library — or forces
    // consumers to import its CSS themselves — on a page that never runs
    // the tour.
    const [{ driver }] = await Promise.all([
      import("driver.js"),
      import("driver.js/dist/driver.css"),
    ]);

    // Guard against two races the kits' simpler per-mount-only lifecycle
    // doesn't hit, but this shared component can: (1) the component
    // unmounted while the lazy import above was still pending, or (2) a
    // newer start() call (e.g. a rapid double-click of replay) has already
    // begun. Either way, never construct/drive/assign a stale instance.
    if (unmountedRef.current || token !== buildTokenRef.current) return;

    // Guards per run because driver.js may report one teardown more than
    // once; a replaced run must also not clear its successor's ref.
    let fired = false;
    let instance: DriverInstance | null = null;
    instance = driver(
      buildDriverConfig(resolvedSteps, scopeClassName, () => {
        if (fired) return;
        fired = true;
        if (driverRef.current === instance) driverRef.current = null;
        onDestroyedRef.current?.();
      }),
    ) as DriverInstance;
    driverRef.current = instance;
    instance.drive();
  }, [steps, scopeClassName]);

  // Stamp at start so interrupted tours do not auto-run on every visit.
  React.useEffect(() => {
    // Reset unconditionally, before the early-return below: this effect
    // (deps []) re-fires on every mount, including React StrictMode's
    // dev-only simulated unmount+remount. Without this reset, the cleanup
    // effect below latches `unmountedRef.current = true` on the simulated
    // unmount and nothing ever clears it again, permanently short-circuiting
    // every future start() call's post-await guard — the tour would
    // silently stop constructing/driving for the rest of the page's life
    // under StrictMode (which every kit runs in dev), while `onFirstSeen`
    // (below) still fires normally since it happens before that guard.
    unmountedRef.current = false;
    if (!isHomeRoute || seenAtMountRef.current) return;
    runTourTask(onFirstSeen);
    const id = requestAnimationFrame(() => runTourTask(start));
    return () => cancelAnimationFrame(id);
    // Intentionally mount-only, matching every kit's own effect; replay
    // after this is manual.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only by design
  }, []);

  // Resume a cross-page replay once the caller's own navigation has landed
  // us back on the tour's home route.
  React.useEffect(() => {
    if (!pendingReplayRef.current || !isHomeRoute) return;
    pendingReplayRef.current = false;
    const id = requestAnimationFrame(() => runTourTask(start));
    return () => cancelAnimationFrame(id);
    // `start` is deliberately NOT a dependency here: this effect should
    // only react to isHomeRoute transitions. A consumer passing an inline/
    // identity-churning `steps` resolver (the README's own recommended
    // SSR-safe pattern) changes `start`'s identity on every render — if
    // this effect depended on it, two commits landing in the same frame
    // (realistic right after a router.push: pathname update, then RSC
    // payload settling) could re-run this effect, consume
    // `pendingReplayRef`, schedule an rAF, then have the cleanup cancel
    // that rAF before it fires because a newer effect instance already
    // spent the flag — silently dropping the replay with no error and no
    // drive() call. Reading `start` via the closure (current value at the
    // time the rAF callback actually runs) is fine either way.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `start` is read at rAF time
  }, [isHomeRoute]);

  React.useEffect(() => {
    ensureScopedStyles(scopeClassName);
  }, [scopeClassName]);

  // Tear the overlay down on unmount (e.g. a route change mid-tour), and
  // flag the async-import race guard above.
  React.useEffect(() => {
    return () => {
      unmountedRef.current = true;
      driverRef.current?.destroy();
      driverRef.current = null;
    };
  }, []);

  function onReplay() {
    if (!isHomeRoute) {
      pendingReplayRef.current = true;
      navigateHome();
      return;
    }
    runTourTask(start);
  }

  return (
    <button
      type="button"
      data-tour="tour-replay"
      onClick={onReplay}
      aria-label="Replay onboarding tour"
      className={`${FOCUS_RING} bg-primary text-primary-foreground ring-border fixed right-5 bottom-5 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full shadow-lg ring-1 transition-transform motion-reduce:transition-none motion-reduce:hover:scale-100 hover:scale-105`}
    >
      <CircleHelp className="h-6 w-6" />
    </button>
  );
}
