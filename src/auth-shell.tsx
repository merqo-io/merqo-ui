import * as React from "react";
import { ElevatedCard } from "./elevated-card";
import { cn } from "./lib/utils";
import { PAGE_TITLE } from "./recipes";

// Keeps a festive page pattern from running behind the wordmark and tagline. It
// is shown only while the decoration is in the DOM, and fades out entirely inside
// the overhang, which stays clear of the top strip and the card. The mask's black
// is coverage, not a colour.
const BRAND_CLEAR =
  "pointer-events-none absolute -inset-x-4 -inset-y-6 -z-10 hidden bg-background print:hidden group-has-data-[festive=login]/auth:block [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_1rem,black_calc(100%-1rem),transparent),linear-gradient(transparent,black_1.5rem,black_calc(100%-1.5rem),transparent)]";

export type AuthShellProps = {
  /** Kit wordmark, usually wrapped in a link home by the kit. */
  wordmark?: React.ReactNode;
  /** Short line under the wordmark. Rendered only when given. */
  tagline?: React.ReactNode;
  /** Alignment of the title and subtitle inside the card. */
  align?: "start" | "center";
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  /** Legal links or terms copy rendered under the card. */
  footer?: React.ReactNode;
  /**
   * The kit's one identity mark (a small glyph or illustration) anchored to the
   * card's top-end corner. Decorative and `aria-hidden`; it takes the kit's
   * colour through `currentColor`. The library ships no art.
   */
  signature?: React.ReactNode;
  /**
   * A full page layer behind the card, such as `FestiveLoginDecoration`. It
   * positions itself against `main`; one carrying `data-festive="login"` also
   * pushes the content below its top strip and clears a `bg-background` area
   * behind the wordmark and tagline.
   */
  decoration?: React.ReactNode;
  className?: string;
};

function Brand({
  wordmark,
  tagline,
  decorated,
}: Pick<AuthShellProps, "wordmark" | "tagline"> & { decorated: boolean }): React.ReactElement | null {
  if (!wordmark && !tagline) return null;
  return (
    <div className={cn("mb-8 text-center", decorated && "relative isolate")}>
      {decorated ? <div aria-hidden="true" data-slot="brand-clear" className={BRAND_CLEAR} /> : null}
      {wordmark}
      {tagline ? <div className="mt-2 text-sm text-muted-foreground">{tagline}</div> : null}
    </div>
  );
}

/**
 * Centred card for sign-in, MFA and reset pages. Presentational and
 * server-renderable, so it carries no client directive.
 */
export function AuthShell({
  wordmark,
  tagline,
  align = "start",
  title,
  subtitle,
  children,
  footer,
  signature,
  decoration,
  className,
}: AuthShellProps): React.ReactElement {
  const centred = align === "center" ? "text-center" : undefined;
  return (
    <main
      className={cn(
        "flex min-h-screen items-center justify-center p-5",
        decoration && "group/auth relative has-data-[festive=login]:pt-16",
        className,
      )}
    >
      {decoration}
      <div className={cn("w-full max-w-md", decoration && "relative")}>
        <Brand wordmark={wordmark} tagline={tagline} decorated={Boolean(decoration)} />
        <ElevatedCard className={cn("px-7 pt-9 pb-8", (signature || decoration) && "relative")}>
          {signature ? (
            <div aria-hidden="true" className="peer pointer-events-none absolute top-4 end-4 size-10 text-primary [&_img]:size-full [&_img]:object-contain [&_svg]:size-full">
              {signature}
            </div>
          ) : null}
          <h1 className={cn(PAGE_TITLE, centred, signature && (align === "center" ? "px-12 peer-empty:px-0" : "pe-12 peer-empty:pe-0"))}>{title}</h1>
          {subtitle ? (
            <p className={cn("mt-1.5 text-sm text-muted-foreground", centred)}>{subtitle}</p>
          ) : null}
          <div className="mt-7">{children}</div>
        </ElevatedCard>
        {footer ? (
          <footer className="mt-6 text-center text-xs text-muted-foreground">{footer}</footer>
        ) : null}
      </div>
    </main>
  );
}
