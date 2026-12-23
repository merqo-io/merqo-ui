import * as React from "react";
import type { Festival } from "../src/festive-calendar";
import { FestiveMotifArt } from "../src/festive/motif-art";
import { FestivePatternArt } from "../src/festive/pattern-art";
import { FestiveStripArt } from "../src/festive/strip-art";

const FESTIVALS: Record<Festival, string> = {
  "chinese-new-year": "Chinese New Year",
  "hari-raya-puasa": "Hari Raya Puasa",
  "national-day": "National Day",
  deepavali: "Deepavali",
  christmas: "Christmas",
};

// The narrow strip follows its box so a 360px phone shows it unclipped.
function PhoneStrip({ festival }: { festival: Festival }) {
  const box = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(360);
  React.useLayoutEffect(() => {
    const node = box.current!;
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box} className="max-w-[360px]">
      <FestiveStripArt festival={festival} width={width} scale={0.82} />
    </div>
  );
}

export function FestiveGallery({ theme }: { theme: "light" | "dark" }) {
  return (
    <div className={`${theme === "dark" ? "dark " : ""}space-y-8 bg-background p-3 text-foreground`}>
      {(Object.keys(FESTIVALS) as Festival[]).map((festival) => (
        <div key={festival} className="space-y-3">
          <h3 className="flex items-center gap-2 font-medium">
            {FESTIVALS[festival]} ({theme})
            <FestiveMotifArt festival={festival} />
            <FestiveMotifArt festival={festival} className="size-12" />
          </h3>
          <PhoneStrip festival={festival} />
          <div className="overflow-x-auto">
            <FestiveStripArt festival={festival} width={1200} />
          </div>
          <div className="h-64 border border-border">
            <FestivePatternArt festival={festival} id={`festive-${theme}-${festival}`} />
          </div>
        </div>
      ))}
    </div>
  );
}
