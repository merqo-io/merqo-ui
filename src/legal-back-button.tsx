"use client";

import * as React from "react";
import { FOCUS_RING } from "./recipes";

export function LegalBackButton() {
  return (
    <button
      type="button"
      onClick={() => window.history.back()}
      className={`${FOCUS_RING} -mt-3.5 -ml-2 mb-0.5 inline-flex min-h-11 items-center px-2 text-xs text-muted-foreground hover:text-foreground active:text-foreground`}
    >
      ← Back
    </button>
  );
}
