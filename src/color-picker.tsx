"use client";

import * as React from "react";
import { HexColorInput, HexColorPicker } from "react-colorful";

import { cn } from "./lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { FOCUS_RING, FOCUS_RING_FLUSH } from "./recipes";

export interface ColorPickerProps {
  /** Hex colour such as `#1a2b3c`. */
  value: string;
  onChange: (value: string) => void;
  /** Accessible name of the swatch button; the hex field adds " hex value". */
  label: string;
  className?: string;
  /** Disables the swatch and the hex field. */
  disabled?: boolean;
}

/** Swatch button that opens a hex colour picker with a typed hex field. */
export function ColorPicker({
  value,
  onChange,
  label,
  className,
  disabled = false,
}: ColorPickerProps): React.ReactElement {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          disabled={disabled}
          style={{ backgroundColor: value }}
          className={cn(
            `${FOCUS_RING} h-11 w-11 shrink-0 cursor-pointer rounded-xl border disabled:cursor-not-allowed disabled:opacity-50`,
            className,
          )}
        />
      </PopoverTrigger>
      <PopoverContent className="w-auto space-y-2 p-3">
        <HexColorPicker color={value} onChange={onChange} />
        <HexColorInput
          color={value}
          onChange={onChange}
          prefixed
          disabled={disabled}
          aria-label={`${label} hex value`}
          className={`${FOCUS_RING_FLUSH} h-9 w-full rounded-lg border bg-background px-2 text-center font-mono text-sm uppercase disabled:cursor-not-allowed disabled:opacity-50`}
        />
      </PopoverContent>
    </Popover>
  );
}
