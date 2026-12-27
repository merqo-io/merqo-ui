"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ADMIN_WIDTH } from "./admin-width";
import { cn } from "./lib/utils";

// The width of a cue (`w-10`, `scroll-px-10`): an active tab clears it.
const CUE = 40;

function reveal(strip: HTMLElement, tab: Element | null, behavior: ScrollBehavior) {
  if (!tab) return;
  const box = strip.getBoundingClientRect();
  const target = tab.getBoundingClientRect();
  const before = target.left - (box.left + CUE);
  const after = target.right - (box.right - CUE);
  // A tab wider than the clear space keeps its start in view.
  const by = before < 0 ? before : Math.max(0, Math.min(after, before));
  // Not `scrollIntoView`, which also scrolls the page.
  if (by !== 0) strip.scrollTo?.({ left: strip.scrollLeft + by, behavior });
}

function Cue({ side }: { side: "earlier" | "later" }) {
  const Icon = side === "earlier" ? ChevronLeft : ChevronRight;
  return (
    <div
      data-slot={`${side}-tabs`}
      aria-hidden="true"
      className={cn(
        "from-background via-background/90 text-foreground pointer-events-none absolute top-3 bottom-1 flex w-10 items-center to-transparent",
        side === "earlier" ? "left-0 justify-start bg-linear-to-r pl-1" : "right-0 justify-end bg-linear-to-l pr-1",
      )}
    >
      <Icon className="size-4" />
    </div>
  );
}

const current = (strip: HTMLElement) => strip.querySelector('[aria-current="page"]');

/**
 * The scrolling row of `AdminShell`. It lives in its own client module so the
 * shell stays usable from a Server Component.
 */
export function AdminTabStrip({
  active,
  items,
  children,
}: {
  /** Href of the current tab; a change brings that tab into view. */
  active?: string;
  /** Names every link in the strip; a change means new elements to watch. */
  items: string;
  children: React.ReactNode;
}): React.ReactElement {
  const ref = React.useRef<HTMLElement>(null);
  const shown = React.useRef(active);
  const [edges, setEdges] = React.useState({ earlier: false, later: false });

  const measure = React.useCallback(() => {
    const el = ref.current;
    if (!el) return;
    // A pixel of slack absorbs fractional scroll positions under zoom.
    const earlier = el.scrollLeft > 1;
    const later = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setEdges((now) => (now.earlier === earlier && now.later === later ? now : { earlier, later }));
  }, []);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const changed = shown.current !== active;
    shown.current = active;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    reveal(el, current(el), changed && !still ? "smooth" : "auto");
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const size = () => `${el.clientWidth} ${el.scrollWidth}`;
    let last = size();
    const observer = new ResizeObserver(() => {
      // The first report repeats the size just handled, and jumping again
      // would cut the smooth scroll short.
      if (size() !== last) {
        last = size();
        reveal(el, current(el), "auto");
      }
      measure();
    });
    observer.observe(el);
    // Tabs change width when the web font arrives.
    for (const child of el.children) observer.observe(child);
    return () => observer.disconnect();
  }, [active, items, measure]);

  // Browsers leave a partly visible link where it is on focus, even under a
  // cue. Only for keyboard focus: a pointer focuses on the way down, and moving
  // the tab then would lose the press.
  const onFocus = (event: React.FocusEvent<HTMLElement>) => {
    if (event.target.matches(":focus-visible")) reveal(event.currentTarget, event.target, "auto");
  };

  return (
    <div className={cn("relative", ADMIN_WIDTH)}>
      <nav
        ref={ref}
        aria-label="Admin sections"
        onScroll={measure}
        onFocus={onFocus}
        className="flex scroll-px-10 items-center gap-1 overflow-x-auto px-5 pt-3 pb-1"
      >
        {children}
      </nav>
      {edges.earlier ? <Cue side="earlier" /> : null}
      {edges.later ? <Cue side="later" /> : null}
    </div>
  );
}
