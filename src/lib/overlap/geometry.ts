/**
 * The two discs. Both have the same size, and the part they share is exactly as large as the match:
 * at 62% the orange lens covers 62% of each disc.
 *
 * All distances here are given in radii, so x = 0 means "on top of each other" and x = 2 means "they only touch".
 */

/** How much of a disc the other one covers when their centres are x radii apart. */
export function sharedFraction(x: number): number {
  if (x <= 0) return 1;
  if (x >= 2) return 0;
  return (2 * Math.acos(x / 2) - (x / 2) * Math.sqrt(4 - x * x)) / Math.PI;
}

/**
 * The other way round: how far apart the centres must be so that the discs share the given fraction.
 * There is no formula for this, so we search: Newton's method for speed, and bisection when a step would leave the range.
 */
export function distanceFor(fraction: number): number {
  if (!(fraction > 0)) return 2;
  if (fraction >= 1) return 0;
  let low = 0;
  let high = 2;
  let x = 2 - 1.6 * fraction ** 0.7;
  for (let step = 0; step < 40; step++) {
    const error = sharedFraction(x) - fraction;
    if (Math.abs(error) < 1e-12) break;
    // More overlap than wanted: the centres have to move apart.
    if (error > 0) low = x;
    else high = x;
    const slope = -Math.sqrt(Math.max(0, 4 - x * x)) / Math.PI;
    const next = slope ? x - error / slope : Number.NaN;
    x = next > low && next < high ? next : (low + high) / 2;
  }
  return x;
}

export interface Point {
  x: number;
  y: number;
}

/** Both discs around one lens. The axis is the line through the two centres: 0 is horizontal, Math.PI / 2 is vertical. */
export interface Pair {
  you: Point;
  job: Point;
  lens: Point;
  radius: number;
  /** Width of the lens along the axis. Zero or less when the discs do not overlap. */
  lensWidth: number;
  axis: number;
}

export function pairAround(lens: Point, radius: number, lensWidth: number, axis: number): Pair {
  const half = radius - lensWidth / 2;
  const [dx, dy] = [Math.cos(axis) * half, Math.sin(axis) * half];
  return { you: { x: lens.x - dx, y: lens.y - dy }, job: { x: lens.x + dx, y: lens.y + dy }, lens, radius, lensWidth, axis };
}

export function pairFor(fraction: number, lens: Point, radius: number, axis: number): Pair {
  return pairAround(lens, radius, (2 - distanceFor(fraction)) * radius, axis);
}

/** Half the length of the lens, from its middle to one of its two tips. */
export function lensHalfLength(radius: number, lensWidth: number): number {
  const half = radius - lensWidth / 2;
  return lensWidth <= 0 ? 0 : Math.sqrt(Math.max(0, radius * radius - half * half));
}

const round = (value: number) => Math.round(value * 100) / 100;

/** The lens as its own shape: two arcs between the points where the circles cross. */
export function lensPath({ lens, radius, lensWidth, axis }: Pair): string {
  if (lensWidth <= 0.01) return "";
  if (lensWidth >= 2 * radius - 0.01) return `M ${round(lens.x - radius)} ${round(lens.y)} a ${round(radius)} ${round(radius)} 0 1 0 ${round(radius * 2)} 0 a ${round(radius)} ${round(radius)} 0 1 0 ${round(-radius * 2)} 0 Z`;
  const reach = lensHalfLength(radius, lensWidth);
  const [nx, ny] = [-Math.sin(axis) * reach, Math.cos(axis) * reach];
  const r = round(radius);
  const [ax, ay, bx, by] = [lens.x + nx, lens.y + ny, lens.x - nx, lens.y - ny].map(round);
  return `M ${ax} ${ay} A ${r} ${r} 0 0 0 ${bx} ${by} A ${r} ${r} 0 0 0 ${ax} ${ay} Z`;
}
