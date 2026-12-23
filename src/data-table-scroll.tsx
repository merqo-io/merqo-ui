"use client";

import * as React from "react";

type Edges = { scrolled: boolean; more: boolean };

/**
 * The scroll frame of a `DataTable` with a pinned first column. It lives in its
 * own client module so the table stays usable from a Server Component.
 */
export function DataTableScroll({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): React.ReactElement {
  const ref = React.useRef<HTMLDivElement>(null);
  const [edges, setEdges] = React.useState<Edges>({ scrolled: false, more: false });

  const measure = React.useCallback(() => {
    const el = ref.current;
    if (!el) return;
    // Focus scrolls a control into view ignoring the pinned column over it.
    const pinned = el.querySelector<HTMLElement>("th, td");
    if (pinned) el.style.scrollPaddingLeft = `${pinned.offsetWidth}px`;
    const scrolled = el.scrollLeft > 0;
    // A pixel of slack absorbs fractional scroll positions under zoom.
    const more = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setEdges((now) =>
      now.scrolled === scrolled && now.more === more ? now : { scrolled, more },
    );
  }, []);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [measure]);

  return (
    <div className="group/scroll relative" data-scrolled={edges.scrolled}>
      {/* Focusable so arrow keys can scroll the hidden columns into view. */}
      <div
        ref={ref}
        role="region"
        aria-label={label}
        tabIndex={0}
        onScroll={measure}
        className="focus-visible:outline-ring relative w-full overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        {children}
      </div>
      {edges.more && (
        <div
          data-slot="more-columns"
          aria-hidden="true"
          className="from-foreground/15 pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-linear-to-l to-transparent"
        />
      )}
    </div>
  );
}
