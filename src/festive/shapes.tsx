import type { ReactElement } from "react";
import { range, round, swag, swagY } from "./geometry";
import * as colour from "./palette";

export function Line({ d, stroke, width = 1 }: { d: string; stroke: string; width?: number }): ReactElement {
  return <path d={d} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" />;
}

export function Dot({ x, y, r, fill, opacity }: { x: number; y: number; r: number; fill: string; opacity?: number }): ReactElement {
  return <circle cx={round(x)} cy={round(y)} r={r} fill={fill} opacity={opacity} />;
}

export function Star({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }): ReactElement {
  const points = range(10).map((i) => {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const reach = i % 2 ? r * 0.42 : r;
    return `${round(x + reach * Math.cos(angle))} ${round(y + reach * Math.sin(angle))}`;
  });
  return <path fill={fill} d={`M${points.join("L")}Z`} />;
}

export function Blossom({ x, y, r, rotate = 0 }: { x: number; y: number; r: number; rotate?: number }): ReactElement {
  const around = (distance: number, offset: number) =>
    range(5).map((i) => {
      const angle = rotate + i * 1.2566 - offset;
      return { i, x: x + distance * Math.cos(angle), y: y + distance * Math.sin(angle) };
    });
  return (
    <>
      {around(r, 1.571).map((p) => (
        <Dot key={p.i} x={p.x} y={p.y} r={round(r * 0.74)} fill={p.i % 2 ? colour.PETAL_PINK : colour.PETAL_LIGHT} />
      ))}
      <Dot x={x} y={y} r={round(r * 0.5)} fill={colour.BLOSSOM_HEART} />
      {around(r * 0.75, 0.94).map((p) => (
        <Dot key={p.i} x={p.x} y={p.y} r={round(r * 0.14)} fill={colour.POLLEN} />
      ))}
    </>
  );
}

interface LeafProps {
  x: number;
  y: number;
  rotate: number;
  length: number;
  width: number;
  fill: string;
  vein: string;
}

export function Leaf({ x, y, rotate, length, width, fill, vein }: LeafProps): ReactElement {
  const blade = `M0 0C${width} ${length * 0.3} ${width * 0.8} ${length * 0.7} 0 ${length}C${-width * 0.8} ${length * 0.7} ${-width} ${length * 0.3} 0 0Z`;
  return (
    <g transform={`translate(${round(x)} ${round(y)}) rotate(${round(rotate)})`}>
      <path d={blade} fill={fill} />
      <Line d={`M0 1V${length - 2}`} stroke={vein} width={0.6} />
    </g>
  );
}

export function Marigold({ x, y, r, orange }: { x: number; y: number; r: number; orange: boolean }): ReactElement {
  const petal = orange ? colour.ORANGE : colour.MARIGOLD_YELLOW;
  const shade = orange ? colour.MARIGOLD_ORANGE_SHADE : colour.MARIGOLD_YELLOW_SHADE;
  return (
    <>
      <Dot x={x} y={y} r={r} fill={petal} />
      <circle cx={round(x)} cy={round(y)} r={round(r * 0.72)} fill="none" stroke={shade} strokeWidth={1.1} strokeDasharray="1.7 1.2" />
      <Dot x={x} y={y} r={round(r * 0.3)} fill={shade} />
    </>
  );
}

export function Crescent({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }): ReactElement {
  const tipX = round(r * 0.45);
  const tipY = round(r * 0.89);
  const inner = round(r * 0.9);
  return (
    <path
      transform={`translate(${round(x)} ${round(y)}) rotate(-28)`}
      fill={fill}
      d={`M${tipX} ${-tipY}A${r} ${r} 0 1 0 ${tipX} ${tipY}A${inner} ${inner} 0 1 1 ${tipX} ${-tipY}Z`}
    />
  );
}

export function Ketupat({ x, y, size }: { x: number; y: number; size: number }): ReactElement {
  const cell = size / 4;
  const tail = round(y + size * 0.66);
  const weave = range(16).filter((i) => ((i % 4) + (i >> 2)) % 2);
  return (
    <>
      <Line d={`M${x} ${tail}q-4 3-2.5 8M${x} ${tail}q4 3 2.5 8`} stroke={colour.TASSEL_GREEN} width={1.5} />
      <g transform={`translate(${round(x)} ${round(y)}) rotate(45)`}>
        <rect x={-size / 2} y={-size / 2} width={size} height={size} rx={1.2} fill={colour.WEAVE_GREEN} />
        {weave.map((i) => (
          <rect
            key={i}
            x={round(-size / 2 + (i % 4) * cell)}
            y={round(-size / 2 + (i >> 2) * cell)}
            width={round(cell)}
            height={round(cell)}
            fill={colour.WEAVE_LIME}
          />
        ))}
      </g>
    </>
  );
}

interface BuntingProps {
  x: number;
  width: number;
  /** Stretch of the repeat the pennants fill, as offsets from `x`. */
  from: number;
  to: number;
}

/** Alternating red and white pennants on a red cord. */
export function Bunting({ x, width, from, to }: BuntingProps): ReactElement {
  const sag = 6.5;
  const top = 4;
  // An odd count starts and ends the run on a red pennant.
  const count = Math.max(3, Math.round((to - from) / 23) | 1);
  const at = (offset: number) => swagY(offset / width, sag, top);
  return (
    <>
      <Line d={swag(x, width, sag, top)} stroke={colour.CORD_RED} width={1.5} />
      {to > from &&
        range(count).map((i) => {
          const left = from + ((to - from) * (i + 0.04)) / count;
          const right = from + ((to - from) * (i + 0.96)) / count;
          const mid = (left + right) / 2;
          return (
            <path
              key={i}
              data-pennant=""
              d={`M${round(x + left)} ${round(at(left))}L${round(x + right)} ${round(at(right))}L${round(x + mid)} ${round(at(mid) + 17)}Z`}
              fill={i % 2 ? colour.WHITE : colour.RED}
              stroke={colour.RED}
              strokeWidth={0.8}
              strokeLinejoin="round"
            />
          );
        })}
    </>
  );
}

const PETAL_ANGLES = { back: [142, -142], top: [0], side: [70, -70] } as const;

function OrchidPetal({ turn, length, width, fill }: { turn: number; length: number; width: number; fill: string }) {
  const blade = `M0 0C${round(-width * 0.35)} ${round(-length * 0.3)} ${round(-width * 1.35)} ${round(-length * 0.72)} 0 ${-length}C${round(width * 1.35)} ${round(-length * 0.72)} ${round(width * 0.35)} ${round(-length * 0.3)} 0 0Z`;
  return (
    <g transform={`rotate(${turn})`}>
      <path d={blade} fill={fill} stroke={colour.ORCHID_EDGE} strokeWidth={0.5} />
      <Line d={`M0-2.5V${round(-length * 0.72)}`} stroke={colour.ORCHID_VEIN} width={0.6} />
    </g>
  );
}

/** An orchid bloom centred on the origin, about 26 units across. */
export function Orchid(): ReactElement {
  return (
    <g data-orchid="">
      {PETAL_ANGLES.back.map((turn) => (
        <OrchidPetal key={turn} turn={turn} length={11.5} width={5} fill={colour.ORCHID_PINK} />
      ))}
      {PETAL_ANGLES.top.map((turn) => (
        <OrchidPetal key={turn} turn={turn} length={12} width={5.4} fill={colour.ORCHID_PINK} />
      ))}
      {PETAL_ANGLES.side.map((turn) => (
        <OrchidPetal key={turn} turn={turn} length={13} width={7.2} fill={colour.ORCHID_ROSE} />
      ))}
      <path
        d="M0-.5C-2 2-5.5 4-5 7C-4.3 9.5-1.8 8.8 0 10.5C1.8 8.8 4.3 9.5 5 7C5.5 4 2 2 0-.5Z"
        fill={colour.ORCHID_LIP}
        stroke={colour.ORCHID_LIP_EDGE}
        strokeWidth={0.5}
      />
      <path d="M-2.3-.4C-2.3 2.6 2.3 2.6 2.3-.4C2-2.6-2-2.6-2.3-.4Z" fill={colour.ORCHID_THROAT} />
      <Dot x={0} y={-0.8} r={1.1} fill={colour.WHITE} />
    </g>
  );
}

// One star of the flag, repeated around (15.03, 9).
const FLAG_STAR = "m15.03 3.475-1.01393 3.120554 2.654502-1.928609h-3.281145l2.654502 1.928609z";

/**
 * The Singapore flag, `height` tall and 3:2, its top left corner at `x`, `y`.
 * Legal limits: the design stays unaltered, upright, unrotated, unanimated,
 * whole and uncovered. The grey outline lies outside the flag's edge.
 */
export function SingaporeFlag({ x, y, height }: { x: number; y: number; height: number }): ReactElement {
  return (
    <g data-flag="" transform={`translate(${round(x)} ${round(y)}) scale(${height / 36})`}>
      <rect x={-1} y={-1} width={56} height={38} fill={colour.FLAG_OUTLINE} />
      <path d="M0 0h54v36H0z" fill={colour.WHITE} />
      <path d="M0 0h54v18H0z" fill={colour.FLAG_RED} />
      <circle cx={11.405} cy={9} r={6.625} fill={colour.WHITE} />
      <circle cx={15.03} cy={9} r={7.25} fill={colour.FLAG_RED} />
      {[0, 72, 144, 216, 288].map((turn) => (
        <path key={turn} transform={`rotate(${turn} 15.03 9)`} d={FLAG_STAR} fill={colour.WHITE} />
      ))}
    </g>
  );
}
