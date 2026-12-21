"use client";

import * as React from "react";

import { LiveRegion } from "../live-region";
import { cn } from "../lib/utils";

const WARN_RATIO = 0.9;

type CountLabels = {
  /** Announced once when the count reaches 90% of `maxLength`. */
  warning?: string;
  /** Announced once when the count reaches `maxLength`. */
  limit?: string;
};

const DEFAULT_LABELS = {
  warning: "Approaching character limit",
  limit: "Character limit reached",
} as const;

type ChangeHandler = (
  e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
) => void;

type CountedFieldProps = {
  as: "input" | "textarea";
  maxLength: number;
  fieldClassName: string;
  countLabels?: CountLabels;
  // Not a ref callback: Server Components cannot pass functions here, and
  // `ref` itself is forwarded through React 19 props.
} & Record<string, unknown>;

function lengthOf(v: unknown): number {
  if (typeof v === "string") return v.length;
  if (typeof v === "number") return String(v).length;
  return 0;
}

function CountedField({
  as: Tag,
  maxLength,
  fieldClassName,
  countLabels,
  id,
  value,
  defaultValue,
  onChange,
  "aria-describedby": describedBy,
  ...rest
}: CountedFieldProps) {
  const autoId = React.useId();
  const counterId = `${(id as string | undefined) ?? autoId}-count`;
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const controlled = value !== undefined;
  const [typed, setTyped] = React.useState(() => lengthOf(defaultValue));
  const length = controlled ? lengthOf(value) : typed;

  // A form reset restores defaultValue without firing input or change, so the
  // count would go stale. The reset applies after the event, hence the frame.
  React.useEffect(() => {
    const form = wrapperRef.current?.querySelector(Tag)?.form;
    if (!form || controlled) return;
    let frame = 0;
    const onReset = () => {
      frame = requestAnimationFrame(() => setTyped(lengthOf(defaultValue)));
    };
    form.addEventListener("reset", onReset);
    return () => {
      form.removeEventListener("reset", onReset);
      cancelAnimationFrame(frame);
    };
  }, [Tag, controlled, defaultValue]);

  let level: "ok" | "warn" | "limit" = "ok";
  if (length >= maxLength) level = "limit";
  else if (length >= maxLength * WARN_RATIO) level = "warn";

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setTyped(e.target.value.length);
    (onChange as ChangeHandler | undefined)?.(e);
  };

  const field = React.createElement(Tag, {
    ...rest,
    id,
    maxLength,
    className: fieldClassName,
    "aria-describedby": [describedBy as string | undefined, counterId]
      .filter(Boolean)
      .join(" "),
    onChange: handleChange,
    ...(controlled ? { value } : { defaultValue }),
  });

  const announce = {
    ok: "",
    warn: countLabels?.warning ?? DEFAULT_LABELS.warning,
    limit: countLabels?.limit ?? DEFAULT_LABELS.limit,
  };

  return (
    <div
      ref={wrapperRef}
      data-slot="counted-field"
      className="grid w-full gap-1"
    >
      {field}
      <span
        id={counterId}
        data-level={level}
        className={cn(
          "text-right text-xs tabular-nums pointer-coarse:text-sm",
          level === "ok" && "text-muted-foreground",
          level === "warn" && "text-warning",
          level === "limit" && "text-destructive",
        )}
      >
        {length.toLocaleString()} / {maxLength.toLocaleString()}
      </span>
      <LiveRegion message={announce[level]} />
    </div>
  );
}

export { CountedField };
export type { CountLabels };
