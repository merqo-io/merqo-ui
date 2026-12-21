import * as React from "react";

import { cn } from "../lib/utils";
import { CountedField, type CountLabels } from "./counted-field";

type TextareaProps = React.ComponentProps<"textarea"> & {
  /** Show a live "n / maxLength" counter. Needs `maxLength`; off by default. */
  showCount?: boolean;
  /** Translatable screen-reader announcements for the counter. */
  countLabels?: CountLabels;
};

function Textarea({
  className,
  showCount,
  countLabels,
  ...props
}: TextareaProps) {
  const classes = cn(
    "flex field-sizing-content min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:ring-destructive/40",
    className,
  );
  if (showCount && props.maxLength !== undefined) {
    return (
      <CountedField
        as="textarea"
        data-slot="textarea"
        fieldClassName={classes}
        countLabels={countLabels}
        {...props}
        maxLength={props.maxLength}
      />
    );
  }
  return <textarea data-slot="textarea" className={classes} {...props} />;
}

export { Textarea };
export type { TextareaProps };
