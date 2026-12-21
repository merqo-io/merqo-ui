"use client";

import * as React from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";

import { cn } from "../lib/utils";
import { POPUP_TRANSITION } from "../recipes";

// Lets Tooltip tell whether an app-level provider exists. A provider per
// tooltip would reset Radix's skip-delay window, so neighbouring tooltips
// could never open instantly while the user is browsing a toolbar.
const TooltipProviderContext = React.createContext(false);

function TooltipProvider({
  delayDuration = 300,
  skipDelayDuration = 300,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipProviderContext.Provider value={true}>
      <TooltipPrimitive.Provider
        data-slot="tooltip-provider"
        delayDuration={delayDuration}
        skipDelayDuration={skipDelayDuration}
        {...props}
      />
    </TooltipProviderContext.Provider>
  );
}

function Tooltip({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  const hasProvider = React.useContext(TooltipProviderContext);
  const root = <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
  return hasProvider ? root : <TooltipProvider>{root}</TooltipProvider>;
}

function TooltipTrigger({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

function TooltipContent({
  className,
  sideOffset = 0,
  collisionPadding = 8,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn(
          // Design-critique fix: this used to be `bg-primary text-primary-foreground`
          // (a solid brand-colored bubble), which made InfoTooltip render as two
          // visually different components depending on `trigger` — hover mode (this
          // component) vs. tap mode (`ui/popover.tsx`'s neutral `bg-popover`
          // bordered card). Matching PopoverContent's neutral treatment here means
          // switching `trigger` only changes the interaction model, not the look.
          // Radix gives the positioned wrapper `min-width: max-content`, so
          // without a cap a long sentence stays on one line and runs off a
          // phone screen. The cap keeps it inside the viewport and lets
          // `text-balance` wrap it; `contentClassName` can widen it. The 1rem
          // it leaves is the 8px `collisionPadding` kept on each side.
          "max-w-[min(20rem,calc(100vw-1rem))]",
          "bg-popover text-popover-foreground border animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-50 w-fit origin-(--radix-tooltip-content-transform-origin) rounded-md px-3 py-1.5 text-xs text-balance shadow-md",
          POPUP_TRANSITION,
          className,
        )}
        {...props}
      >
        {children}
        <TooltipPrimitive.Arrow className="bg-popover fill-popover z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-xs" />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
