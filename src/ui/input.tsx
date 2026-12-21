import * as React from "react";

import { cn } from "../lib/utils";
import { CountedField, type CountLabels } from "./counted-field";

// `size` is the visual scale; the native numeric attribute is omitted on purpose.
type InputProps = Omit<React.ComponentProps<"input">, "size"> & {
  size?: "default" | "lg";
  /** Show a live "n / maxLength" counter. Needs `maxLength`; off by default. */
  showCount?: boolean;
  /** Translatable screen-reader announcements for the counter. */
  countLabels?: CountLabels;
};

function Input({
  className,
  type,
  size = "default",
  showCount,
  countLabels,
  ...props
}: InputProps) {
  const classes = cn(
    "h-9 pointer-coarse:h-11 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground text-ellipsis placeholder:text-ellipsis disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30",
    "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
    "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
    size === "lg" && "h-11 rounded-xl text-base",
    className,
  );
  if (showCount && props.maxLength !== undefined) {
    return (
      <CountedField
        as="input"
        type={type}
        data-slot="input"
        fieldClassName={classes}
        countLabels={countLabels}
        {...props}
        maxLength={props.maxLength}
      />
    );
  }
  return <input type={type} data-slot="input" className={classes} {...props} />;
}

export { Input };
export type { InputProps };
