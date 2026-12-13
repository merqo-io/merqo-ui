import * as React from "react";
import { cn } from "./lib/utils";

export type PageContainerWidth = "full" | "form";

export interface PageContainerProps extends React.ComponentProps<"div"> {
  /** `full` for data and list pages, `form` for profile, settings and single-record forms. */
  width?: PageContainerWidth;
}

// The kit layout's <main> already caps at max-w-7xl, so `full` adds no cap of
// its own. Pages and their loading.tsx share this component so the skeleton
// and the page can never resolve to different widths.
const WIDTH_CLASS: Record<PageContainerWidth, string> = {
  full: "w-full",
  form: "mx-auto w-full max-w-lg md:max-w-4xl",
};

export function PageContainer({
  width = "full",
  className,
  ...props
}: PageContainerProps) {
  return <div className={cn(WIDTH_CLASS[width], className)} {...props} />;
}
