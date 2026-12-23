import { PartyPopper } from "lucide-react";
import type { AccountMenuPreference } from "./account-menu";
import type { useFestiveSwitch } from "./use-festival";

/** The account menu row that turns festive decorations off on this device. */
export function festivePreference({ off, setOff }: ReturnType<typeof useFestiveSwitch>): AccountMenuPreference {
  const option = (label: string, value: boolean) => ({
    label,
    icon: PartyPopper,
    checked: off === value,
    // The menu stays open so the vendor sees the page change behind it.
    onSelect: (event: Event) => {
      event.preventDefault();
      setOff(value);
    },
  });
  return {
    id: "festive",
    label: "Festive decorations",
    icon: PartyPopper,
    valueLabel: off ? "Off" : "On",
    options: [option("On", false), option("Off", true)],
  };
}
