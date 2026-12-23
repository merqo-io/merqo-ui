"use client";

import { useSyncExternalStore } from "react";
import { festivalOn, type Festival } from "./festive-calendar";
import { readStored, writeStored } from "./stored-value";
import { sgDayKey, type DateInput } from "./time";

const OFF_KEY = "merqo:festive-off";
// The law allows the Singapore flag to be displayed this way from 1 July to 30
// September only. The national-day run carries it, so the rule is checked here
// as well as implied by the run's dates.
const FLAG_MONTHS = ["07", "08", "09"];

const listeners = new Set<() => void>();
// Holds only a choice storage refused, so a blocked-storage tab still obeys.
let unsaved: boolean | null = null;

function runningOn(input: DateInput): Festival | null {
  const festival = festivalOn(input);
  if (festival === "national-day" && !FLAG_MONTHS.includes(sgDayKey(input).slice(5, 7))) return null;
  return festival;
}

const isOff = () => unsaved ?? readStored(OFF_KEY) === true;

function setOff(off: boolean): void {
  unsaved = writeStored(OFF_KEY, off) ? null : off;
  listeners.forEach((listener) => listener());
}

// Visibility changes re-read the clock, so a tab left open drops a finished run.
function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/**
 * The festival to decorate for, or null when no run is on or the vendor turned
 * decorations off. `now` (an ISO string from the server) is what the server
 * and hydration passes read; without it both are null, so a static page stays
 * static and cannot mismatch. After hydration the device clock decides.
 */
export function useFestival(now?: string): Festival | null {
  return useSyncExternalStore(
    subscribe,
    () => (isOff() ? null : runningOn(Date.now())),
    () => (now === undefined ? null : runningOn(now)),
  );
}

/** For the control that turns decorations off: `running` ignores the choice. */
export function useFestiveSwitch() {
  const running = useSyncExternalStore(subscribe, () => runningOn(Date.now()), () => null);
  const off = useSyncExternalStore(subscribe, isOff, () => false);
  return { running, off, setOff };
}
