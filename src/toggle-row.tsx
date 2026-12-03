"use client";

import * as React from "react";

import { cn } from "./lib/utils";
import { Switch } from "./ui/switch";

export interface ToggleRowProps {
  /** Ties the label and description to the switch. */
  id: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  /** Posts `value` (default "on") with a form while checked; nothing when off. */
  name?: string;
  value?: string;
  /** Shown under the row, e.g. nested fields that apply while on. */
  children?: React.ReactNode;
  className?: string;
}

/** Bordered setting row: switch, label and optional help text. */
export function ToggleRow({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
  name,
  value,
  children,
  className,
}: ToggleRowProps): React.ReactElement {
  const descriptionId = description ? `${id}-description` : undefined;
  return (
    <div className={cn("rounded-xl border bg-muted/40 p-3", className)}>
      <div className="flex items-start gap-3">
        <Switch
          id={id}
          checked={checked}
          onCheckedChange={onCheckedChange}
          disabled={disabled}
          name={name}
          value={value}
          aria-describedby={descriptionId}
          className="mt-0.5"
        />
        <label htmlFor={id} className="text-sm">
          <span className="font-medium">{label}</span>
          {description ? (
            <span
              id={descriptionId}
              className="mt-0.5 block text-xs text-muted-foreground"
            >
              {description}
            </span>
          ) : null}
        </label>
      </div>
      {children ? <div className="mt-3">{children}</div> : null}
    </div>
  );
}
