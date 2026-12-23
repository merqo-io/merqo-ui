import type { ReactElement, ReactNode } from "react";
import type { Festival } from "../festive-calendar";
import { range, round, swag, swagY } from "./geometry";
import { SWAY } from "./motion";
import * as colour from "./palette";
import { Blossom, Bunting, Crescent, Dot, Ketupat, Leaf, Line, Marigold, Orchid, SingaporeFlag } from "./shapes";

interface Strip {
  /** Preferred width of one repeat; the real width flexes to fit whole repeats. */
  unit: number;
  /** Repeats are added in groups of this size. */
  group?: number;
  span: (x: number, width: number, index: number) => ReactNode;
  /** Ornament where two repeats meet, and at both ends. */
  pin?: (x: number, index: number, width: number) => ReactNode;
}

function lantern(x: number, width: number) {
  const c = x + width / 2;
  return (
    <>
      <Line d={swag(x, width, 3.5)} stroke={colour.GOLD} width={1.2} />
      <g {...SWAY}>
        <Line d={`M${round(c)} 5V9`} stroke={colour.GOLD} width={1.2} />
        <rect x={round(c - 4)} y={8} width={8} height={2.4} rx={0.8} fill={colour.GOLD} />
        <ellipse cx={round(c)} cy={17} rx={10.5} ry={7.4} fill={colour.RED} />
        <ellipse cx={round(c)} cy={17} rx={5.4} ry={7.4} fill="none" stroke={colour.BRIGHT_GOLD} strokeWidth={0.9} />
        <Line d={`M${round(c)} 9.8V24.2`} stroke={colour.BRIGHT_GOLD} width={0.9} />
        <rect x={round(c - 4)} y={23.4} width={8} height={2.4} rx={0.8} fill={colour.GOLD} />
        <Line d={`M${round(c - 2)} 26V32M${round(c)} 26V34M${round(c + 2)} 26V32`} stroke={colour.RED} width={1.2} />
      </g>
    </>
  );
}

function plumSprig(x: number) {
  return (
    <>
      <Line d={`M${round(x - 15)} 9Q${round(x - 4)} 7 ${round(x)} 2Q${round(x + 5)} 9 ${round(x + 14)} 7`} stroke={colour.TWIG} width={1.5} />
      <Blossom x={x} y={5} r={4} />
      <Blossom x={x - 11} y={8.5} r={2.7} rotate={0.5} />
      <Blossom x={x + 11} y={7.5} r={2.4} rotate={0.2} />
    </>
  );
}

function ketupatCord(x: number, width: number) {
  const left = x + width * 0.28;
  const right = x + width * 0.74;
  return (
    <>
      <Line d={`M${round(x)} 1.5H${round(x + width)}`} stroke={colour.GOLD} width={1.2} />
      {range(9).map((i) => (
        <Dot key={i} x={x + (width * (i + 0.5)) / 9} y={2.6} r={1.5} fill={i % 2 ? colour.BEAD_GREEN : colour.GOLD} />
      ))}
      <g {...SWAY}>
        <Line d={`M${round(left)} 2V8`} stroke={colour.GOLD} />
        <Ketupat x={round(left)} y={17} size={13} />
      </g>
      <g {...SWAY}>
        <Line d={`M${round(right)} 2V8`} stroke={colour.GOLD} />
        <Crescent x={right} y={14} r={6.6} fill={colour.GOLD} />
      </g>
    </>
  );
}

function toran(x: number, width: number) {
  const flowers = 13;
  return (
    <>
      {range(6).map((i) => {
        const t = (i + 1) / 7;
        const fill = i % 2 ? colour.LEAF_GREEN : colour.LEAF_LIGHT;
        return (
          <Leaf key={i} x={x + width * t} y={swagY(t, 5) + 1} rotate={(t - 0.5) * -24} length={15} width={4} fill={fill} vein={colour.LEAF_VEIN} />
        );
      })}
      {range(flowers).map((i) => {
        const t = (i + 0.5) / flowers;
        return <Marigold key={i} x={x + width * t} y={swagY(t, 5) + 2.6} r={4.7} orange={i % 2 === 1} />;
      })}
    </>
  );
}

function tassel(x: number) {
  return (
    <g {...SWAY}>
      <Leaf x={x} y={22} rotate={0} length={12} width={3.8} fill={colour.LEAF_GREEN} vein={colour.LEAF_VEIN} />
      <Marigold x={x} y={5} r={5.2} orange />
      <Marigold x={x} y={13} r={4.7} orange={false} />
      <Marigold x={x} y={20.6} r={4.2} orange />
    </g>
  );
}

function pineNeedles(x: number, width: number): [string, string] {
  const count = 84;
  const sag = 6.5;
  const paths: [string, string] = ["", ""];
  for (const i of range(count)) {
    const t = i / count;
    const tilt = (i % 2 ? 1 : -1) * (0.65 + ((i * 7) % 5) * 0.13);
    const angle = tilt + Math.atan2(4 * sag * (1 - 2 * t), width);
    const length = 6 + ((i * 3) % 4);
    paths[i % 4 < 2 ? 0 : 1] +=
      `M${round(x + width * t)} ${round(swagY(t, sag) + 1.5)}l${round(length * Math.cos(angle))} ${round(length * Math.sin(angle))}`;
  }
  return paths;
}

function pineGarland(x: number, width: number) {
  const [dark, light] = pineNeedles(x, width);
  const bulbs = [colour.RED, colour.BULB_AMBER, colour.BULB_ORANGE];
  return (
    <>
      <Line d={dark} stroke={colour.PINE_DARK} width={1.7} />
      <Line d={light} stroke={colour.PINE_LIGHT} width={1.5} />
      {[0.16, 0.33, 0.5, 0.67, 0.84].map((t, i) => {
        const cx = round(x + width * t);
        const cy = round(swagY(t, 6.5) + 8);
        return (
          <g key={t}>
            <rect x={round(cx - 1.3)} y={round(cy - 4.6)} width={2.6} height={2.2} fill={colour.BULB_CAP} />
            <ellipse cx={cx} cy={cy} rx={2.7} ry={3.7} fill={bulbs[i % 3]} />
            <Dot x={cx - 0.8} y={cy - 1.2} r={0.8} fill={colour.WHITE} opacity={0.75} />
          </g>
        );
      })}
    </>
  );
}

function bow(x: number) {
  return (
    <g transform={`translate(${round(x)} 6)`}>
      <g {...SWAY}>
        <path d="M0 0L-6 14L-2.8 12.6L-1 15ZM0 0L6 14L2.8 12.6L1 15Z" fill={colour.DEEP_RED} />
        <path d="M0 0C-5-7-12-5-11 0C-12 5-5 6 0 0ZM0 0C5-7 12-5 11 0C12 5 5 6 0 0Z" fill={colour.RED} />
        <Dot x={0} y={0} r={2.4} fill={colour.DEEP_RED} />
      </g>
    </g>
  );
}

// Room the pennants leave either side of a National Day pin, by what hangs there.
const ORCHID_GAP = 9;
const FLAG_GAP = 23;
const FLAG_HEIGHT = 23;
// An orchid swings from its top, so its petals reach past their resting place
// towards the neighbouring flag.
const SWAY_ROOM = 8;

// A narrower repeat cannot keep a flag clear of both the pennants and a swaying orchid.
const flagFits = (width: number) => width > ORCHID_GAP + FLAG_GAP + SWAY_ROOM;

function nationalBunting(x: number, width: number, index: number) {
  const gap = (pin: number) => (pin % 2 && flagFits(width) ? FLAG_GAP : ORCHID_GAP);
  return <Bunting x={x} width={width} from={gap(index)} to={width - gap(index + 1)} />;
}

// Orchids and flags take turns; the even repeat count puts an orchid at both ends.
function nationalPin(x: number, index: number, width: number) {
  if (index % 2) {
    const half = (FLAG_HEIGHT * 1.5) / 2;
    return flagFits(width) && <SingaporeFlag x={x - half} y={5} height={FLAG_HEIGHT} />;
  }
  return (
    <g transform={`translate(${round(x)} 16) scale(1.05)`}>
      <g {...SWAY}>
        <Orchid />
      </g>
    </g>
  );
}

const STRIPS: Record<Festival, Strip> = {
  "chinese-new-year": { unit: 138, span: lantern, pin: plumSprig },
  "hari-raya-puasa": { unit: 128, span: ketupatCord },
  "national-day": { unit: 160, group: 2, span: nationalBunting, pin: nationalPin },
  deepavali: { unit: 122, span: toran, pin: tassel },
  christmas: { unit: 140, span: pineGarland, pin: bow },
};

const HEIGHT = 38;

export interface FestiveStripArtProps {
  festival: Festival;
  /** Width of the container in CSS pixels. */
  width: number;
  scale?: number;
}

/** The hanging garland, decorative only. */
export function FestiveStripArt({ festival, width, scale = 1 }: FestiveStripArtProps): ReactElement {
  const { unit, group = 1, span, pin } = STRIPS[festival];
  const drawn = width / scale;
  const count = group * Math.max(1, Math.round(drawn / (unit * group)));
  const step = drawn / count;
  return (
    <svg width={width} height={HEIGHT * scale} viewBox={`0 0 ${round(drawn)} ${HEIGHT}`} aria-hidden="true">
      {range(count).map((i) => (
        <g key={`span-${i}`} data-strip-unit="">
          {span(i * step, step, i)}
        </g>
      ))}
      {pin && range(count + 1).map((i) => <g key={`pin-${i}`}>{pin(i * step, i, step)}</g>)}
    </svg>
  );
}
