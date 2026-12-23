import type { ReactElement, ReactNode } from "react";
import type { Festival } from "../festive-calendar";
import { SPIN } from "./motion";
import * as colour from "./palette";
import { Blossom, Crescent, Dot, Line } from "./shapes";

const HOLLY_LEAF =
  "M12 14Q9.6 11.8 10.4 9.2Q7.6 9.6 7 6.6Q4.8 7.4 2.2 4.2Q2 8 3.9 9Q3 11.6 5.8 12.4Q6.4 15.4 12 14Z";

const crescentLantern = (
  <>
    <Crescent x={11} y={12} r={9.5} fill={colour.GOLD} />
    <Line d="M15.5 5V10" stroke={colour.GOLD} />
    <path d="M13 10h5l1.2 3.5L17.5 18h-4l-1.7-4.5Z" fill={colour.BEAD_GREEN} />
    <path d="M15.5 12c1.4 1.6 1.2 3.6 0 4-1.2-.4-1.4-2.4 0-4Z" fill={colour.POLLEN} />
  </>
);

const pinwheel = (
  <g {...SPIN}>
    {[0, 90, 180, 270].map((turn) => (
      <g key={turn} transform={`rotate(${turn} 12 12)`}>
        <path d="M12 12V2.5Q18.5 3.5 18 9Z" fill={colour.RED} />
        <path d="M12 12L18 9L12 7Z" fill={colour.WHITE} stroke={colour.RED} strokeWidth={0.6} />
      </g>
    ))}
    <circle cx={12} cy={12} r={1.7} fill={colour.WHITE} stroke={colour.RED} strokeWidth={0.8} />
  </g>
);

/** Shared with the Deepavali backdrop, which draws it larger. */
export const diya = (
  <>
    <path d="M13 2C17 7 16.4 11.5 13 12.4C9.6 11.5 9.4 7 13 2Z" fill={colour.ORANGE} />
    <path d="M13 6.4C15 9 14.7 11.3 13 11.9C11.3 11.3 11.2 9 13 6.4Z" fill={colour.POLLEN} />
    <path d="M1.5 12.5Q12 16.5 22.5 12.5Q21 21.5 12 21.5Q3 21.5 1.5 12.5Z" fill={colour.CLAY} />
    <path d="M1.5 12.5Q12 17.5 22.5 12.5Q12 14.5 1.5 12.5Z" fill={colour.GOLD} />
    {[7, 12, 17].map((x) => (
      <Dot key={x} x={x} y={x === 12 ? 18.2 : 17.6} r={1} fill={colour.POLLEN} />
    ))}
  </>
);

const holly = (
  <>
    <path d={HOLLY_LEAF} fill={colour.PINE_DARK} />
    <path transform="translate(24 0) scale(-1 1)" d={HOLLY_LEAF} fill={colour.PINE_LIGHT} />
    <Dot x={9.4} y={16} r={2.9} fill={colour.RED} />
    <Dot x={14.8} y={16} r={2.9} fill={colour.HOLLY_BERRY_SHADE} />
    <Dot x={12} y={19.6} r={2.9} fill={colour.RED} />
    <Dot x={8.6} y={15.2} r={0.7} fill={colour.WHITE} />
    <Dot x={11.2} y={18.8} r={0.7} fill={colour.WHITE} />
  </>
);

const MOTIFS: Record<Festival, ReactNode> = {
  "chinese-new-year": <Blossom x={12} y={12} r={6.2} />,
  "hari-raya-puasa": crescentLantern,
  "national-day": pinwheel,
  deepavali: diya,
  christmas: holly,
};

export interface FestiveMotifArtProps {
  festival: Festival;
  className?: string;
}

/** The small ornament that sits beside a logo, decorative only. */
export function FestiveMotifArt({ festival, className }: FestiveMotifArtProps): ReactElement {
  return (
    <svg className={className} width={24} height={24} viewBox="0 0 24 24" aria-hidden="true">
      {MOTIFS[festival]}
    </svg>
  );
}
