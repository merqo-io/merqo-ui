"use client";

import * as React from "react";
import { Tabs as TabsPrimitive } from "radix-ui";

import { cn } from "../lib/utils";
import { MOTION_STATE } from "../recipes";

function Tabs({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex flex-col gap-4", className)}
      {...props}
    />
  );
}

const SLIDE_MS = 200;

type Pill = { x: number; y: number; w: number; h: number; slides: boolean };

function TabsList({
  className,
  children,
  ref,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List>) {
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const [pill, setPill] = React.useState<Pill | null>(null);
  const lastActive = React.useRef<HTMLElement | null>(null);
  const slidStartedAt = React.useRef(0);

  // The indicator is measured from the active trigger so it follows any label
  // width or resize. It only slides when the active trigger changes; mount and
  // size-only re-measures snap, so it never slides in from the corner or lags a
  // resize, except that a resize during a slide leaves it running so the slide
  // is not cut short. A MutationObserver covers click, touch, keyboard,
  // controlled changes and tabs added or removed later without wrapping
  // Radix's state.
  React.useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => measure());
    function observeTriggers() {
      if (!resizeObserver) return;
      resizeObserver.observe(list!);
      for (const trigger of list!.querySelectorAll('[data-slot="tabs-trigger"]')) {
        resizeObserver.observe(trigger);
      }
    }
    function measure() {
      observeTriggers();
      const active = list!.querySelector<HTMLElement>(
        '[data-slot="tabs-trigger"][data-state="active"]',
      );
      if (!active || !active.offsetWidth || !active.offsetHeight) {
        lastActive.current = null;
        setPill(null);
        return;
      }
      const changed = lastActive.current !== null && lastActive.current !== active;
      lastActive.current = active;
      if (changed) slidStartedAt.current = Date.now();
      const next = {
        x: active.offsetLeft,
        y: active.offsetTop,
        w: active.offsetWidth,
        h: active.offsetHeight,
      };
      const sliding = Date.now() - slidStartedAt.current < SLIDE_MS;
      setPill((prev) => {
        if (prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h) {
          return prev;
        }
        const slides = changed || (sliding && !!prev?.slides);
        return { ...next, slides };
      });
    }
    measure();
    const mutationObserver =
      typeof MutationObserver === "undefined"
        ? null
        : new MutationObserver(() => measure());
    mutationObserver?.observe(list, {
      attributes: true,
      attributeFilter: ["data-state"],
      childList: true,
      subtree: true,
    });
    let cancelled = false;
    if (typeof document !== "undefined" && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) measure();
      });
    }
    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  }, []);

  const setRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      listRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-indicator={pill ? "on" : undefined}
      ref={setRefs}
      className={cn(
        "group/tabs-list relative inline-flex w-full items-center gap-1 rounded-xl border border-border bg-card p-1",
        className,
      )}
      {...props}
    >
      {pill && (
        <span
          aria-hidden="true"
          data-slot="tabs-indicator"
          className={cn(
            "pointer-events-none absolute top-0 left-0 rounded-lg bg-primary/10 transition-[transform,width,height]",
            MOTION_STATE,
            "motion-reduce:duration-1!",
            !pill.slides && "transition-none",
          )}
          style={{
            width: pill.w,
            height: pill.h,
            transform: `translate(${pill.x}px, ${pill.y}px)`,
          }}
        />
      )}
      {children}
    </TabsPrimitive.List>
  );
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        // h-11 = a 44px touch target (iPad-friendly); flex-1 splits the bar
        // evenly. Keyboard focus + arrow-key nav come from Radix.
        "relative inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold whitespace-nowrap text-muted-foreground transition-[color,background-color] duration-200 ease-out motion-reduce:duration-1 outline-none hover:text-foreground data-[state=inactive]:active:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 group-not-data-[indicator=on]/tabs-list:data-[state=active]:bg-primary/10 data-[state=active]:text-primary disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("outline-none", className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
