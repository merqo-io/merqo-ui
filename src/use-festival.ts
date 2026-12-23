"use client";

import { useSyncExternalStore } from "react";
import { festivalOn, type Festival } from "./festive-calendar";
import { readStored, writeStored } from "./stored-value";
import { sgDayKey, type DateInput } from "./time";

const LOOK_KEY = "merqo:festive-look";
// The law allows the Singapore flag to be displayed this way from 1 July to 30
// September only. The national-day run carries it, so the rule is checked here
// as well as implied by the run's dates.
const FLAG_MONTHS = ["07", "08", "09"];

/** How this device shows decorations: the pattern toned to the page, in its own colours, or nothing at all. */
export type FestiveLook = "subtle" | "colour" | "off";

const listeners = new Set<() => void>();
// Holds only a choice storage refused, so a blocked-storage tab still obeys.
let unsaved: FestiveLook | null = null;

function runningOn(input: DateInput): Festival | null {
  const festival = festivalOn(input);
  if (festival === "national-day" && !FLAG_MONTHS.includes(sgDayKey(input).slice(5, 7))) return null;
  return festival;
}

const parseLook = (raw: unknown): FestiveLook | null => (raw === "colour" || raw === "off" ? raw : null);
const storedLook = (): FestiveLook => unsaved ?? readStored(LOOK_KEY, parseLook) ?? "subtle";

function setLook(look: FestiveLook): void {
  unsaved = writeStored(LOOK_KEY, look) ? null : look;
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
    () => (storedLook() === "off" ? null : runningOn(Date.now())),
    () => (now === undefined ? null : runningOn(now)),
  );
}

// The server cannot read the device, so it and the first paint are subtle.
export function useFestiveLook(): FestiveLook {
  return useSyncExternalStore(subscribe, storedLook, () => "subtle");
}

/** For the control that picks the look: `running` ignores the choice. */
export function useFestiveSwitch() {
  const running = useSyncExternalStore(subscribe, () => runningOn(Date.now()), () => null);
  const look = useFestiveLook();
  return { running, look, setLook };
}
