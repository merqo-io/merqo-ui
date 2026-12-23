/** One decimal place keeps the markup short and identical between renders. */
export const round = (value: number): number => Number(value.toFixed(1));

export const range = (length: number): number[] => Array.from({ length }, (_, i) => i);

/** A cord hanging between two pins: a quadratic curve dropping `sag` mid-way. */
export const swag = (x: number, width: number, sag: number, y = 1.5): string =>
  `M${round(x)} ${y}Q${round(x + width / 2)} ${y + 2 * sag} ${round(x + width)} ${y}`;

/** Height of that cord at `t`, from 0 at the left pin to 1 at the right. */
export const swagY = (t: number, sag: number, y = 1.5): number => y + 4 * sag * t * (1 - t);
