import type { ReactElement, ReactNode } from "react";
import type { Festival } from "../festive-calendar";
import { range } from "./geometry";
import { diya } from "./motif-art";
import * as colour from "./palette";
import { Blossom, Crescent, Dot, Ketupat, Leaf, Line, Marigold, Orchid, Star } from "./shapes";
import { TONE_CSS } from "./tone";

type SharedFestival = Exclude<Festival, "national-day">;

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

const fireworks = range(12).map((i) => {
  const reach = i % 2 ? 8 : 11.5;
  const fill = i % 2 ? colour.BRIGHT_GOLD : colour.RED;
  return (
    <g key={i} transform={`rotate(${i * 30})`}>
      <Line d={`M0-3.5V${2 - reach}`} stroke={fill} width={1.3} />
      <Dot x={0} y={-reach} r={1.2} fill={fill} />
    </g>
  );
});

const orchidBud = (
  <>
    <path d="M0 8Q1 3 0 0" stroke={colour.TASSEL_GREEN} strokeWidth={1.4} fill="none" />
    <path d="M0 1C-4-1-3.5-7 0-9C3.5-7 4-1 0 1Z" fill={colour.BUD_PINK} stroke={colour.BUD_EDGE} strokeWidth={0.5} />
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

const PIECES: Record<SharedFestival, Pieces> = {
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

const TILE_HEIGHT = 210;

// The layout most festivals share: piece, x, y, rotation, scale.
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

type Placement = readonly [piece: ReactNode, x: number, y: number, turn: number, size: number];

interface Tile {
  width: number;
  placements: readonly Placement[];
}

const sharedTile = (pieces: Pieces): Tile => ({
  width: 230,
  placements: PLACEMENTS.map(([piece, x, y, turn, size]) => [pieces[piece], x, y, turn, size]),
});

const redStar = <Star x={0} y={0} r={5} fill={colour.RED} />;
const redDot = <Dot x={0} y={0} r={2} fill={colour.RED} />;

// The flag never goes in this backdrop: tiles are cropped at the box edges, and it may only be shown whole.
const nationalDayTile: Tile = {
  width: 260,
  placements: [
    [<Orchid key="orchid" />, 50, 48, -10, 1.7],
    [fireworks, 182, 50, 0, 1.9],
    [fireworks, 72, 152, 10, 1.5],
    [<Orchid key="orchid" />, 202, 148, 12, 1.9],
    [orchidBud, 138, 176, 25, 1.1],
    [redStar, 118, 24, 12, 1],
    [redDot, 232, 60, 0, 1],
    [redDot, 22, 96, 0, 1],
    [redStar, 150, 112, -10, 1],
    [redDot, 112, 186, 0, 1],
    [redStar, 244, 190, 8, 1],
  ],
};

const TILES: Record<Festival, Tile> = {
  "chinese-new-year": sharedTile(PIECES["chinese-new-year"]),
  "hari-raya-puasa": sharedTile(PIECES["hari-raya-puasa"]),
  "national-day": nationalDayTile,
  deepavali: sharedTile(PIECES.deepavali),
  christmas: sharedTile(PIECES.christmas),
};

export interface FestivePatternArtProps {
  festival: Festival;
  /** Page-unique id for the SVG `<pattern>`. */
  id: string;
  scale?: number;
  className?: string;
  /** Repaints the artwork as tones of the page's own background. */
  tone?: boolean;
  /**
   * Where the tiling starts, in the SVG's own pixels: the middle of a tile
   * across, and the top of one down. Lets separate SVGs share one pattern.
   */
  origin?: { centre: number; top: number };
}

/** A tiled backdrop that fills its box, decorative only. */
export function FestivePatternArt({ festival, id, scale = 1, className, tone, origin }: FestivePatternArtProps): ReactElement {
  const { width, placements } = TILES[festival];
  return (
    <svg className={className} width="100%" height="100%" aria-hidden="true" data-festive-tone={tone || undefined}>
      <defs>
        {tone && <style dangerouslySetInnerHTML={{ __html: TONE_CSS }} />}
        <pattern
          id={id}
          x={origin && origin.centre - (width * scale) / 2}
          y={origin?.top}
          width={width * scale}
          height={TILE_HEIGHT * scale}
          patternUnits="userSpaceOnUse"
        >
          <g transform={`scale(${scale})`}>
            {placements.map(([piece, x, y, turn, size]) => (
              <g key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
                {piece}
              </g>
            ))}
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
