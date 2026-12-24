import type { Zone } from "@/lib/motion/label-physics";
import { lensHalfLength, type Pair, type Point } from "./geometry";

export interface SizedLabel {
  id: string;
  zone: Zone;
  width: number;
  height: number;
  /** Where the label is now. It keeps a place close to that, so that the picture does not jump when one label moves. */
  at?: Point | null;
  /** The visitor put it exactly there. The others make room. */
  chosen?: boolean;
}

/** The outer limits for labels that hang over the edge of a disc, so that they stay on the screen and away from the words beside it. */
export interface Sides {
  left: number;
  right: number;
}

type Interval = [from: number, to: number];

interface Slot {
  y: number;
  /** Labels may use this much. In a crescent it reaches over the outer edge of the disc. */
  span: Interval;
  /** The part of it that really lies in the zone. */
  real: Interval;
  /** Which end touches the lens: -1 the left one, 1 the right one, 0 neither. */
  inner: -1 | 0 | 1;
  /** Its labels look over the top or the bottom of the disc. */
  rim: boolean;
  /** This row is cut in two by the number. A label that is wider than its half would cover the number. */
  beside: boolean;
  used: number;
  labels: SizedLabel[];
}

/** One way to put rows into a zone. */
interface Layout {
  start: number;
  row: number;
  /** Which one wins when two are equally good. */
  handicap: number;
}

const SPACE = 14;
/** Rows stand further apart when there are only a few labels, up to this much. */
const LOOSE = 30;
/** Air above and below a label. */
const AIR = 6;
/** How far the outer labels of a full row may look over the edge. */
const LOOK_OUT = 46;

const length = ([from, to]: Interval) => Math.max(0, to - from);
const middle = ([from, to]: Interval) => (from + to) / 2;

/** The part of a horizontal line that lies inside a circle, or null. The label's upper and lower edge both have to fit. */
function chord(centre: Point, radius: number, y: number, height: number, inside: boolean): Interval | null {
  const edges = [y - height / 2, y + height / 2].map((edge) => Math.abs(edge - centre.y));
  // To be inside, the narrower edge counts. To stay outside, the wider one.
  const crossing = centre.y >= y - height / 2 && centre.y <= y + height / 2;
  const away = inside ? Math.max(...edges) : crossing ? 0 : Math.min(...edges);
  if (away >= radius) return null;
  const half = Math.sqrt(radius * radius - away * away);
  return [centre.x - half, centre.x + half];
}

function without([from, to]: Interval, hole: Interval | null): Interval[] {
  if (!hole || hole[1] <= from || hole[0] >= to) return [[from, to]];
  return ([[from, hole[0]], [hole[1], to]] as Interval[]).filter(([a, b]) => b - a > 12);
}

/** True when a label at this level would touch the number if it stood in the middle. */
const isBeside = (zone: Zone, y: number, height: number, pair: Pair, number: { height: number }) => zone === "both" && Math.abs(y - pair.lens.y) < (number.height + height) / 2;

/** Free places for a label of this height at this level of a zone. */
function freeAt(zone: Zone, y: number, height: number, pair: Pair, number: { width: number; height: number }): Interval[] {
  const [you, job] = [pair.you, pair.job];
  if (zone === "both") {
    const [a, b] = [chord(you, pair.radius, y, height, true), chord(job, pair.radius, y, height, true)];
    if (!a || !b) return [];
    const both: Interval = [Math.max(a[0], b[0]), Math.min(a[1], b[1])];
    if (both[1] - both[0] < 12) return [];
    return without(both, isBeside(zone, y, height, pair, number) ? [pair.lens.x - number.width / 2, pair.lens.x + number.width / 2] : null);
  }
  const [own, other] = zone === "you" ? [you, job] : [job, you];
  const line = chord(own, pair.radius, y, height, true);
  return line ? without(line, chord(other, pair.radius, y, height, false)) : [];
}

/** Places in a crescent at one level. When it is thin, a label hangs over the outer edge. It never lies on the lens, because that would be a lie. */
function crescentAt(zone: Zone, y: number, height: number, pair: Pair, sides: Sides): Omit<Slot, "used" | "labels">[] {
  const { radius } = pair;
  const [own, other] = zone === "you" ? [pair.you, pair.job] : [pair.job, pair.you];
  if (Math.abs(y - own.y) > radius + height / 2) return [];
  const line = chord(own, radius, y, 0, true) ?? [own.x, own.x];
  const inside = chord(own, radius, y, height, true);
  const lens = chord(other, radius, y, height, false);
  if (!lens) {
    const half = Math.max(length(line) / 2 + LOOK_OUT, radius * 0.75);
    return [{ y, span: [Math.max(sides.left, own.x - half), Math.min(sides.right, own.x + half)], real: line, inner: 0, rim: !inside, beside: false }];
  }
  // Above each other, both crescents have a left and a right horn, on their own side of the lens.
  if (pair.axis && (y - pair.lens.y) * (zone === "you" ? -1 : 1) < 0) return [];
  const slots: Omit<Slot, "used" | "labels">[] = [];
  const outer = inside ?? line;
  if (pair.axis || zone === "you") slots.push({ y, span: [sides.left, lens[0]], real: [Math.min(outer[0], lens[0]), lens[0]], inner: 1, rim: false, beside: false });
  if (pair.axis || zone === "job") slots.push({ y, span: [lens[1], sides.right], real: [lens[1], Math.max(outer[1], lens[1])], inner: -1, rim: false, beside: false });
  return slots;
}

function slotsOf(zone: Zone, { start, row }: Layout, height: number, pair: Pair, number: { width: number; height: number }, sides: Sides): Slot[] {
  const slots: Slot[] = [];
  const reach = Math.ceil((pair.radius * 2) / row) + 1;
  for (let step = -reach; step <= reach; step++) {
    if (zone !== "both") {
      for (const slot of crescentAt(zone, start + step * row, height + AIR, pair, sides)) slots.push({ ...slot, used: 0, labels: [] });
      continue;
    }
    // In the lens the rows start above and below the number, so that no row is cut by its edge.
    const gap = Math.max(row / 2, number.height / 2 + row * 0.62);
    const y = step ? start + Math.sign(step) * (gap + (Math.abs(step) - 1) * row) : start;
    const beside = isBeside(zone, y, height + AIR, pair, number);
    for (const free of freeAt(zone, y, height + AIR, pair, number)) slots.push({ y, span: free, real: free, inner: 0, rim: false, beside, used: 0, labels: [] });
  }
  // A lens that is flatter than two rows and a number: one row above and one below, and they hang over its edge.
  if (zone === "both" && !slots.some((slot) => !slot.beside)) {
    const away = number.height / 2 + row * 0.55;
    const half = lensHalfLength(pair.radius, pair.lensWidth) * 0.6;
    const free: Interval = [pair.lens.x - half, pair.lens.x + half];
    for (const y of [pair.lens.y - away, pair.lens.y + away]) slots.push({ y, span: free, real: free, inner: 0, rim: false, beside: false, used: 0, labels: [] });
  }
  return slots;
}

/** The ways to try. The rows of a crescent can start in the middle, half a row lower or right beside the lens, loose or tight. */
function layoutsOf(zone: Zone, count: number, height: number, pair: Pair): Layout[] {
  // The zone is about as tall as the lens. Two labels in a row are fine, a pile in the middle is not.
  const tall = pair.axis ? Math.max(pair.lensWidth, pair.radius * 0.5) : pair.radius * 1.5;
  const loose = height + Math.min(LOOSE, Math.max(SPACE, tall / count - height));
  if (zone === "both") return [{ start: pair.lens.y, row: loose, handicap: 0 }];
  const beside = (zone === "you" ? pair.job.y - pair.radius : pair.you.y + pair.radius) + (zone === "you" ? -1 : 1) * (height / 2 + AIR);
  return [loose, height + AIR + 2].flatMap((row, tight) => (pair.axis ? [beside, pair.lens.y, pair.lens.y + row / 2] : [pair.lens.y, pair.lens.y + row / 2]).map((start, order) => ({ start, row, handicap: tight * 0.3 + order * 0.05 })));
}

/** The exact place the visitor chose, moved sideways a little if it would stick out. Null when there is no room at that level. */
function chosenPlace(label: SizedLabel, pair: Pair, number: { width: number; height: number }): Point | null {
  const { at, width } = label;
  if (!at) return null;
  const rooms = freeAt(label.zone, at.y, label.height + 6, pair, number).filter(([from, to]) => to - from >= width + 8);
  const spots = rooms.map(([from, to]) => Math.min(Math.max(at.x, from + width / 2 + 4), to - width / 2 - 4));
  const x = spots.sort((a, b) => Math.abs(a - at.x) - Math.abs(b - at.x))[0];
  return x === undefined || Math.abs(x - at.x) > width ? null : { x, y: at.y };
}

/** 0 = the visitor chose the place, 1 = it already has one, 2 = new. */
const turn = (label: SizedLabel) => (label.chosen ? 0 : label.at ? 1 : 2);

/** Puts the labels of one zone into rows, the most important ones first. A low cost means a good picture. */
function fill(group: readonly SizedLabel[], layout: Layout, height: number, pair: Pair, number: { width: number; height: number }, sides: Sides, taken: readonly [Point, SizedLabel][]): { places: [string, Point][]; cost: number } {
  const places: [string, Point][] = [];
  let total = layout.handicap;
  let slots = slotsOf(group[0].zone, layout, height, pair, number, sides);
  for (const [place, label] of taken) slots = slots.flatMap((slot) => cutOut(slot, place, label, height));
  const roomy = slots.reduce((sum, slot) => sum + length(slot.real), 0);
  const heart = roomy ? slots.reduce((sum, slot) => sum + slot.y * length(slot.real), 0) / roomy : pair.lens.y;
  for (const label of group) {
    const fixed = label.chosen ? chosenPlace(label, pair, number) : null;
    if (fixed) {
      places.push([label.id, fixed]);
      slots = slots.flatMap((slot) => cutOut(slot, fixed, label, height));
      continue;
    }
    const usable = slots.filter((slot) => !slot.beside || slot.used + label.width + SPACE <= length(slot.span));
    if (!usable.length) {
      total += 100;
      continue;
    }
    const cost = (slot: Slot) => {
      const needed = slot.used + label.width + SPACE;
      const hangs = Math.max(0, needed - length(slot.real)) / pair.radius;
      const tooMuch = Math.max(0, needed - length(slot.span)) / pair.radius;
      const way = label.at ? (Math.hypot(middle(slot.real) - label.at.x, slot.y - label.at.y) / pair.radius) * 2.4 : (Math.abs(slot.y - heart) / pair.radius) * 0.8;
      // The two big words stand beside the upper half of the discs, so the lower half is a little better.
      const nearWords = !pair.axis && slot.y < pair.lens.y ? 0.06 : 0;
      return way + (slot.used / Math.max(1, length(slot.span))) * 2 + hangs * 7 + tooMuch * 40 + slot.labels.length * 0.15 + (slot.rim ? 0.5 : 0) + nearWords;
    };
    const best = usable.reduce((a, b) => (cost(b) < cost(a) ? b : a));
    total += cost(best);
    best.used += label.width + SPACE;
    best.labels.push(label);
  }
  return { places: [...places, ...slots.flatMap((slot) => spread(slot, sides))], cost: total };
}

/**
 * Gives every label its own place, like setting type by hand: rows above and below the number in the lens,
 * and a loose column (or band) along each crescent. The physics keeps labels near these places and lets them drift.
 * Put the most important labels first: they get the best places.
 */
export function compose(labels: readonly SizedLabel[], pair: Pair, number: { width: number; height: number }, sides?: Sides): Map<string, Point> {
  const limits = sides ?? { left: Math.min(pair.you.x, pair.job.x) - pair.radius - 8, right: Math.max(pair.you.x, pair.job.x) + pair.radius + 8 };
  const places = new Map<string, Point>();
  // The lens comes first. In a flat lens its labels look over the edge, and the crescents leave room for them.
  const taken: [Point, SizedLabel][] = [];
  for (const zone of ["both", "you", "job"] as const) {
    const group = labels.filter((label) => label.zone === zone).sort((a, b) => turn(a) - turn(b));
    if (!group.length) continue;
    const height = Math.max(...group.map((label) => label.height));
    const tries = layoutsOf(zone, group.length, height, pair).map((layout) => fill(group, layout, height, pair, number, limits, taken));
    for (const [id, point] of tries.reduce((a, b) => (b.cost < a.cost ? b : a)).places) {
      places.set(id, point);
      const label = zone === "both" ? group.find((one) => one.id === id) : undefined;
      if (label) taken.push([point, label]);
    }
  }
  return places;
}

/** Takes the room of one label out of a row. */
function cutOut(slot: Slot, place: Point, label: SizedLabel, height: number): Slot[] {
  if (Math.abs(slot.y - place.y) >= (label.height + height) / 2 + 4) return [slot];
  const hole: Interval = [place.x - label.width / 2 - SPACE / 2, place.x + label.width / 2 + SPACE / 2];
  return without(slot.span, hole).flatMap((span): Slot[] => {
    const real: Interval = [Math.max(span[0], slot.real[0]), Math.min(span[1], slot.real[1])];
    const inner = (slot.inner === 1 && span[1] === slot.span[1]) || (slot.inner === -1 && span[0] === slot.span[0]) ? slot.inner : 0;
    return length(real) > 12 || inner ? [{ ...slot, span, real, inner }] : [];
  });
}

/** Shares the free width of a row between its labels. If a crescent is too thin, labels hang over its outer edge. */
function spread({ y, real, inner, labels }: Slot, sides: Sides): [string, Point][] {
  const total = labels.reduce((sum, label) => sum + label.width, 0);
  const free = length(real) - total;
  const gap = free > 0 ? Math.min(free / (labels.length + 1), 46) : SPACE / 2;
  const width = total + gap * (labels.length - 1);
  // The inner edge of the crescent is the edge of the lens. That one must stay free.
  let x = free > 0 || !inner ? middle(real) - width / 2 : inner === 1 ? real[1] - width - SPACE / 2 : real[0] + SPACE / 2;
  return labels.map((label) => {
    const half = label.width / 2;
    const place: [string, Point] = [label.id, { x: Math.min(Math.max(x, sides.left) + half, sides.right - half), y }];
    x += label.width + gap;
    return place;
  });
}
