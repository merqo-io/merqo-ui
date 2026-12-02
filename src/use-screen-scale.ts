"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { z } from "zod";

export const SCREEN_SCALE_STEPS = [0.75, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2] as const;

const DEFAULT_SCALE = 1;
const DEFAULT_INDEX = SCREEN_SCALE_STEPS.indexOf(DEFAULT_SCALE);

const storedScaleSchema = z
  .string()
  .transform((raw) => SCREEN_SCALE_STEPS.findIndex((s) => String(s) === raw))
  .refine((index) => index >= 0);

function readIndex(storageKey: string | null): number {
  if (storageKey === null) return DEFAULT_INDEX;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw === null) return DEFAULT_INDEX;
    const parsed = storedScaleSchema.safeParse(raw);
    return parsed.success ? parsed.data : DEFAULT_INDEX;
  } catch {
    return DEFAULT_INDEX;
  }
}

const listeners = new Set<() => void>();
const memory = new Map<string, number>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

// Only holds a choice storage refused, so a blocked-storage tab still obeys
// the buttons until it reloads.
function currentIndex(storageKey: string | null): number {
  if (storageKey === null) return DEFAULT_INDEX;
  return memory.get(storageKey) ?? readIndex(storageKey);
}

function writeIndex(storageKey: string, index: number): void {
  try {
    window.localStorage.setItem(storageKey, String(SCREEN_SCALE_STEPS[index]));
    memory.delete(storageKey);
  } catch {
    memory.set(storageKey, index);
  }
  listeners.forEach((l) => l());
}

const owners: { size: string }[] = [];
let originalRootSize = "";

// Shared stack so the root's original size is captured once and restored only
// when the last owner leaves, whatever the unmount order.
function claimRoot(size: string): () => void {
  const root = document.documentElement;
  if (owners.length === 0) originalRootSize = root.style.fontSize;
  const entry = { size };
  owners.push(entry);
  root.style.fontSize = size;
  return () => {
    owners.splice(owners.indexOf(entry), 1);
    root.style.fontSize = owners.length > 0 ? owners[owners.length - 1].size : originalRootSize;
  };
}

/**
 * Per-screen text size, remembered on this device under the caller's own
 * `storageKey` so separate screens can differ while browser zoom (shared by the
 * whole site) stays at 100%. Tailwind sizes are rem, which resolve against the
 * root element, so the scale is applied to the root font size while the screen
 * is mounted and restored once the last mounted screen leaves; the most recently
 * applied scale wins while several are mounted. At 100% a screen does not own
 * the root. A `null` key does nothing. The stored value is read after mount so
 * the first render matches the server.
 */
export function useScreenScale(storageKey: string | null) {
  const index = useSyncExternalStore(
    subscribe,
    () => currentIndex(storageKey),
    () => DEFAULT_INDEX,
  );

  useEffect(() => {
    if (index === DEFAULT_INDEX) return;
    return claimRoot(`${Math.round(SCREEN_SCALE_STEPS[index] * 100)}%`);
  }, [index]);

  const change = useCallback(
    (next: number) => {
      if (storageKey === null) return;
      const clamped = Math.min(SCREEN_SCALE_STEPS.length - 1, Math.max(0, next));
      writeIndex(storageKey, clamped);
    },
    [storageKey],
  );

  const set = useCallback(
    (scale: number) => {
      const next = SCREEN_SCALE_STEPS.findIndex((step) => step === scale);
      if (next >= 0) change(next);
    },
    [change],
  );

  return {
    scale: SCREEN_SCALE_STEPS[index],
    percent: Math.round(SCREEN_SCALE_STEPS[index] * 100),
    canDecrease: index > 0,
    canIncrease: index < SCREEN_SCALE_STEPS.length - 1,
    decrease: () => change(index - 1),
    increase: () => change(index + 1),
    reset: () => change(DEFAULT_INDEX),
    set,
  };
}
