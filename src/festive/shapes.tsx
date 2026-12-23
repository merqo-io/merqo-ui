import type { ReactElement } from "react";
import { range, round, swag, swagY } from "./geometry";
import * as colour from "./palette";

export function Line({ d, stroke, width = 1 }: { d: string; stroke: string; width?: number }): ReactElement {
  return <path d={d} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" />;
}

export function Dot({ x, y, r, fill, opacity }: { x: number; y: number; r: number; fill: string; opacity?: number }): ReactElement {
  return <circle cx={round(x)} cy={round(y)} r={r} fill={fill} opacity={opacity} />;
}

export function Star({ x, y, r, fill, stroke }: { x: number; y: number; r: number; fill: string; stroke?: string }): ReactElement {
  const points = range(10).map((i) => {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const reach = i % 2 ? r * 0.42 : r;
    return `${round(x + reach * Math.cos(angle))} ${round(y + reach * Math.sin(angle))}`;
  });
  const outline = stroke ? { stroke, strokeWidth: 1.2, strokeLinejoin: "round" as const } : {};
  return <path fill={fill} {...outline} d={`M${points.join("L")}Z`} />;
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
  flags: number;
  sag: number;
  y?: number;
}

/** Alternating red and white pennants on a red cord. */
export function Bunting({ x, width, flags, sag, y = 1.5 }: BuntingProps): ReactElement {
  const half = (width / flags) * 0.43;
  const reach = 0.43 / flags;
  return (
    <>
      {range(flags).map((i) => {
        const t = (i + 0.5) / flags;
        const mid = x + width * t;
        const left = swagY(t - reach, sag, y);
        const right = swagY(t + reach, sag, y);
        return (
          <path
            key={i}
            d={`M${round(mid - half)} ${round(left)}L${round(mid + half)} ${round(right)}L${round(mid)} ${round((left + right) / 2 + 17)}Z`}
            fill={i % 2 ? colour.WHITE : colour.RED}
            stroke={colour.RED}
            strokeWidth={1}
            strokeLinejoin="round"
          />
        );
      })}
      <Line d={swag(x, width, sag, y)} stroke={colour.CORD_RED} width={1.6} />
    </>
  );
}
