import type { ReactElement, ReactNode } from "react";
import type { Festival } from "../festive-calendar";
import { range } from "./geometry";
import { diya } from "./motif-art";
import * as colour from "./palette";
import { Blossom, Bunting, Crescent, Dot, Ketupat, Leaf, Line, Marigold, Star } from "./shapes";

interface Pieces {
  /** Two large ornaments, and two small fillers between them. */
  first: ReactNode;
  second: ReactNode;
  dot: ReactNode;
  accent: ReactNode;
}

const angpao = (
  <>
    <rect x={-12} y={-18} width={24} height={36} rx={2.5} fill={colour.RED} />
    <path d="M-12-15.5Q-12-18-9.5-18H9.5Q12-18 12-15.5V-9Q0-1-12-9Z" fill={colour.DEEP_RED} />
    <Line d="M-12-9Q0-1 12-9" stroke={colour.GOLD} width={1.2} />
    <Dot x={0} y={-4.5} r={3.6} fill={colour.GOLD} />
    <Line d="M-6 9H6M-4 12.5H4" stroke={colour.GOLD} width={1.3} />
  </>
);

function orange(x: number, y: number) {
  return (
    <>
      <Dot x={x} y={y} r={10} fill={colour.ORANGE} />
      <Dot x={x - 3} y={y - 3} r={3} fill={colour.ORANGE_SHINE} />
      <path d={`M${x} ${y - 9}q2-7 10-6q-2 7-10 6Z`} fill={colour.LEAF_GREEN} />
      <Dot x={x} y={y - 8.6} r={1.3} fill={colour.LEAF_VEIN} />
    </>
  );
}

// National Day uses no flag, and nothing that pairs a crescent with five stars.
const bigStar = (
  <>
    <Star x={0} y={0} r={17} fill={colour.RED} />
    <Star x={0} y={0} r={9} fill={colour.WHITE} />
    <Star x={0} y={0} r={4} fill={colour.RED} />
  </>
);

const rangoli = (
  <>
    {range(8).map((i) => (
      <g key={i} transform={`rotate(${i * 45})`}>
        <Leaf x={0} y={-15} rotate={0} length={10} width={4} fill={i % 2 ? colour.FESTIVE_PINK : colour.ORANGE} vein={colour.WHITE} />
      </g>
    ))}
    <Marigold x={0} y={0} r={5} orange={false} />
  </>
);

function present(box: string, lid: string) {
  return (
    <>
      <rect x={-14} y={-6} width={28} height={21} rx={1.5} fill={box} />
      <rect x={-16} y={-11} width={32} height={7} rx={1.5} fill={lid} />
      <path d="M-2.5-11H2.5V15H-2.5Z" fill={colour.BRIGHT_GOLD} />
      <path
        d="M0-11C-4-20-13-19-11-13C-10-10-4-10 0-11ZM0-11C4-20 13-19 11-13C10-10 4-10 0-11Z"
        fill="none"
        stroke={colour.GOLD}
        strokeWidth={2.4}
      />
    </>
  );
}

const snowflake = range(6).map((i) => (
  <g key={i} transform={`rotate(${i * 60})`}>
    <Line d="M0 0V-11M0-6L-3.4-9M0-6L3.4-9" stroke={colour.SNOW_BLUE} width={1.6} />
  </g>
));

const PIECES: Record<Festival, Pieces> = {
  "chinese-new-year": {
    first: angpao,
    second: (
      <>
        {orange(-8, 2)}
        {orange(9, 4)}
      </>
    ),
    dot: <Dot x={0} y={0} r={2.4} fill={colour.GOLD} />,
    accent: <Blossom x={0} y={0} r={4.5} />,
  },
  "hari-raya-puasa": {
    first: <Ketupat x={0} y={-3} size={23} />,
    second: <Crescent x={0} y={0} r={12} fill={colour.GOLD} />,
    dot: <Dot x={0} y={0} r={2.4} fill={colour.BEAD_GREEN} />,
    accent: <Star x={0} y={0} r={5} fill={colour.GOLD} />,
  },
  "national-day": {
    first: <Bunting x={-21} width={42} flags={3} sag={3} y={-10} />,
    second: bigStar,
    dot: <Dot x={0} y={0} r={2.4} fill={colour.RED} />,
    accent: <Star x={0} y={0} r={5.5} fill={colour.RED} />,
  },
  deepavali: {
    first: <g transform="translate(-20 -20) scale(1.65)">{diya}</g>,
    second: rangoli,
    dot: <Dot x={0} y={0} r={2.4} fill={colour.GOLD} />,
    accent: <Marigold x={0} y={0} r={4.6} orange />,
  },
  christmas: {
    first: present(colour.RED, colour.DEEP_RED),
    second: present(colour.PRESENT_GREEN, colour.PINE_DARK),
    dot: <Dot x={0} y={0} r={2.6} fill={colour.SNOW_BLUE} />,
    accent: snowflake,
  },
};

const TILE_WIDTH = 230;
const TILE_HEIGHT = 210;

// One tile: piece, x, y, rotation, scale.
const PLACEMENTS: readonly (readonly [keyof Pieces, number, number, number, number])[] = [
  ["first", 48, 48, -12, 1],
  ["second", 165, 58, 9, 1],
  ["second", 62, 154, -7, 1],
  ["first", 180, 164, 13, 1],
  ["accent", 108, 102, 0, 1],
  ["accent", 108, 22, 20, 0.8],
  ["dot", 20, 100, 0, 1],
  ["dot", 214, 108, 0, 1],
  ["dot", 118, 184, 0, 1],
  ["dot", 140, 118, 0, 0.8],
  ["dot", 82, 82, 0, 0.8],
  ["dot", 216, 20, 0, 0.8],
];

export interface FestivePatternArtProps {
  festival: Festival;
  /** Page-unique id for the SVG `<pattern>`. */
  id: string;
  scale?: number;
  className?: string;
}

/** A tiled backdrop that fills its box, decorative only. */
export function FestivePatternArt({ festival, id, scale = 1, className }: FestivePatternArtProps): ReactElement {
  const pieces = PIECES[festival];
  return (
    <svg className={className} width="100%" height="100%" aria-hidden="true">
      <defs>
        <pattern id={id} width={TILE_WIDTH * scale} height={TILE_HEIGHT * scale} patternUnits="userSpaceOnUse">
          <g transform={`scale(${scale})`}>
            {PLACEMENTS.map(([piece, x, y, turn, size]) => (
              <g key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
                {pieces[piece]}
              </g>
            ))}
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
