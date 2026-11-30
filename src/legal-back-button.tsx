"use client";

import * as React from "react";

export function LegalBackButton() {
  return (
    <button
      type="button"
      onClick={() => window.history.back()}
      className="-mt-3.5 -ml-2 mb-0.5 inline-flex min-h-11 items-center px-2 text-xs text-muted-foreground hover:text-foreground active:text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      ← Back
    </button>
  );
}
