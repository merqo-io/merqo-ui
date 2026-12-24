import { Ban, Palette, PartyPopper, Sparkles, type LucideIcon } from "lucide-react";
import type { AccountMenuPreference } from "./account-menu";
import type { FestiveLook, useFestiveSwitch } from "./use-festival";

const CHOICES: readonly { look: FestiveLook; label: string; icon: LucideIcon }[] = [
  { look: "subtle", label: "Subtle", icon: Sparkles },
  { look: "colour", label: "Colour", icon: Palette },
  { look: "off", label: "Off", icon: Ban },
];

/** The account menu row that picks how festive decorations look on this device. */
export function festivePreference({ look, setLook }: ReturnType<typeof useFestiveSwitch>): AccountMenuPreference {
  return {
    id: "festive",
    label: "Festive decorations",
    icon: PartyPopper,
    valueLabel: CHOICES.find((choice) => choice.look === look)!.label,
    options: CHOICES.map((choice) => ({
      label: choice.label,
      icon: choice.icon,
      checked: choice.look === look,
      // The menu stays open so the vendor sees the page change behind it.
      onSelect: (event: Event) => {
        event.preventDefault();
        setLook(choice.look);
      },
    })),
  };
}
