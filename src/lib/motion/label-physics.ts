import type { Pair, Point } from "@/lib/overlap/geometry";
import { clamp } from "./spring";

export type Zone = "you" | "both" | "job";

/** For the physics a label is a line of length 2 x reach with round ends of size `radius`. */
export interface Body {
  id: string;
  zone: Zone;
  x: number;
  y: number;
  vx: number;
  vy: number;
  reach: number;
  radius: number;
  /** Follows the finger. Nothing else can move it. */
  held: boolean;
  /** A label under the mouse stands still, so it is easy to catch. */
  calm: boolean;
  /** Each label drifts a little differently. */
  phase: number;
  /** A second copy of a label passes through the others. */
  ghost?: boolean;
  /** Its own place in the composition. Without one it is drawn to the middle of its zone. */
  anchor: Point | null;
}

/** A label that ran into the edge of a disc. The edge bulges there. */
export interface Hit {
  edge: "you" | "job";
  angle: number;
  strength: number;
}

export interface World {
  pair: Pair;
  /** The box around the number. Labels go around it. */
  number: { x: number; y: number; reach: number; radius: number };
  /** 1 right after something changed: labels hurry to their places. 0: they only drift. */
  hurry?: number;
  /** How much labels float around while nobody touches them, 0 to 1. */
  drift?: number;
}

const GAP = 6;
const ROUNDS = 5;
/** Enough while labels only float. */
const QUIET_ROUNDS = 2;
/** The most a label is pushed per round. A label that is far from its place swims there instead of jumping. */
const MAX_PUSH = 3;

/** How much of its way a label still has to go: 0 in its place, 1 far away. Travelling labels slip past each other, or they would jam. */
function travel({ anchor, x, y }: Body): number {
  return anchor ? clamp((Math.hypot(anchor.x - x, anchor.y - y) - 7) / 12, 0, 1) : 0;
}

/** The middle of each zone, where labels are drawn to. */
export function homeOf(zone: Zone, { lens, radius, axis }: Pair): Point {
  const away = zone === "both" ? 0 : zone === "you" ? -radius : radius;
  return { x: lens.x + Math.cos(axis) * away, y: lens.y + Math.sin(axis) * away };
}

/** Which zone a point is in. Outside of both discs it belongs to the nearer one. */
export function zoneAt(x: number, y: number, pair: Pair): Zone {
  const you = Math.hypot(x - pair.you.x, y - pair.you.y);
  const job = Math.hypot(x - pair.job.x, y - pair.job.y);
  if (you < pair.radius && job < pair.radius) return "both";
  return you < job ? "you" : "job";
}

export class LabelPhysics {
  bodies: Body[] = [];
  hits: Hit[] = [];

  step(world: World, seconds: number, now: number): void {
    this.hits = [];
    // A picture without time in it, for example the first one. Speeds are way divided by time, so there is nothing to work out.
    if (seconds <= 0) return;
    const before = this.bodies.map(({ x, y }) => ({ x, y }));
    for (const body of this.bodies) {
      if (body.held) continue;
      this.drift(body, world, seconds, now);
      body.x += body.vx * seconds;
      body.y += body.vy * seconds;
    }
    const quiet = !world.hurry && !this.bodies.some((body) => body.held || Math.abs(body.vx) + Math.abs(body.vy) > 60);
    for (let round = 0; round < (quiet ? QUIET_ROUNDS : ROUNDS); round++) {
      for (let i = 0; i < this.bodies.length; i++) {
        for (let j = i + 1; j < this.bodies.length; j++) this.separate(this.bodies[i], this.bodies[j]);
      }
      for (const body of this.bodies) if (!body.held) this.keepInZone(body, world, round === 0);
    }
    this.bodies.forEach((body, index) => {
      if (body.held) return;
      // The new speed is the movement that is left after all the pushing. This keeps a crowd of labels soft and quiet.
      const keep = Math.exp(-(body.calm && !travel(body) ? 14 : 1.7 + 9 * (body.anchor ? (world.hurry ?? 0) : 0)) * seconds);
      body.vx = clamp(((body.x - before[index].x) / seconds) * keep, -1500, 1500);
      body.vy = clamp(((body.y - before[index].y) / seconds) * keep, -1500, 1500);
    });
  }

  /** Two slow waves per label and a soft pull to its place. Slow enough to read and to catch. */
  private drift(body: Body, { pair, hurry = 0, drift = 1 }: World, seconds: number, now: number): void {
    if (body.calm && !travel(body)) return;
    const time = now / 1000 + body.phase * 9;
    const home = body.anchor ?? homeOf(body.zone, pair);
    const [dx, dy] = [home.x - body.x, home.y - body.y];
    const distance = Math.hypot(dx, dy) || 1;
    const lost = (!body.anchor || travel(body) > 0) && zoneAt(body.x, body.y, pair) !== body.zone;
    const pull = lost ? Math.max(700, distance * 4) : body.anchor ? Math.min(distance * (3.2 + 42 * hurry), 700 + 4000 * hurry) : 6;
    const float = 15 * drift;
    body.vx += (Math.cos(time * 0.47 + body.phase * 5) * float + (dx / distance) * pull) * seconds;
    body.vy += (Math.sin(time * 0.39 + body.phase * 3) * float + (dy / distance) * pull) * seconds;
  }

  private separate(a: Body, b: Body): void {
    if (a.ghost || b.ghost) return;
    const across = a.x - b.x;
    const free = a.reach + b.reach;
    const dx = Math.abs(across) <= free ? 0 : across - Math.sign(across) * free;
    const dy = a.y - b.y;
    const distance = Math.hypot(dx, dy);
    const over = a.radius + b.radius + GAP - distance;
    if (over <= 0) return;
    // Exactly on top of each other: one goes up and one goes down, because labels are wide.
    const [nx, ny] = distance > 0.01 ? [dx / distance, dy / distance] : [0, a.phase > b.phase ? 1 : -1];
    const push = Math.min(over * 0.42, MAX_PUSH) * (1 - Math.max(travel(a), travel(b)));
    const [forA, forB] = a.held ? [0, 1] : b.held ? [1, 0] : [0.5, 0.5];
    a.x += nx * push * forA;
    a.y += ny * push * forA;
    b.x -= nx * push * forB;
    b.y -= ny * push * forB;
  }

  private keepInZone(body: Body, world: World, first: boolean): void {
    const { pair } = world;
    // A place in the composition is always a good place, also when the label is wider than its zone and hangs over the edge.
    if (body.anchor && !travel(body)) return;
    if (body.zone === "both") {
      this.keepInside(body, "you", pair, first, 0.5);
      this.keepInside(body, "job", pair, first, 0.5);
      // A label with a place may fly over the number on its way. Going around it, it could get stuck on the wrong side.
      if (!body.anchor) this.goAround(body, world.number);
      return;
    }
    const [own, other] = body.zone === "you" ? (["you", "job"] as const) : (["job", "you"] as const);
    // When the crescent is thin, a label may hang over its outer edge. It never lies on the lens, because that would be a lie.
    if (!this.hangsOut(body, own, pair)) this.keepInside(body, own, pair, first, 0.16);
    this.keepOutside(body, other, pair, first);
  }

  /** A label whose own place looks over the edge of the disc has to get there. */
  private hangsOut({ anchor, reach, radius }: Body, edge: "you" | "job", pair: Pair): boolean {
    if (!anchor) return false;
    const { x, y } = pair[edge];
    return Math.hypot(Math.abs(anchor.x - x) + reach, anchor.y - y) + radius > pair.radius;
  }

  private keepInside(body: Body, edge: "you" | "job", pair: Pair, first: boolean, stiffness: number): void {
    const centre = pair[edge];
    for (const side of [-1, 1]) {
      const [px, py] = [body.x + side * body.reach - centre.x, body.y - centre.y];
      const distance = Math.hypot(px, py);
      const over = distance + body.radius + GAP - pair.radius;
      if (over <= 0 || distance < 0.01) continue;
      const [nx, ny] = [px / distance, py / distance];
      if (first) this.reportHit(body, edge, nx, ny);
      const push = Math.min(over * stiffness, MAX_PUSH);
      body.x -= nx * push;
      body.y -= ny * push;
    }
  }

  private keepOutside(body: Body, edge: "you" | "job", pair: Pair, first: boolean): void {
    const centre = pair[edge];
    // The point of the label that is closest to the other disc.
    const nearest = clamp(centre.x, body.x - body.reach, body.x + body.reach);
    const [px, py] = [nearest - centre.x, body.y - centre.y];
    const distance = Math.hypot(px, py);
    const over = pair.radius + body.radius + GAP - distance;
    if (over <= 0) return;
    const side = edge === "job" ? -1 : 1;
    const [nx, ny] = distance > 1 ? [px / distance, py / distance] : [Math.cos(pair.axis) * side, Math.sin(pair.axis) * side];
    if (first) this.reportHit(body, edge, -nx, -ny);
    const push = Math.min(over * 0.5, MAX_PUSH);
    body.x += nx * push;
    body.y += ny * push;
  }

  private goAround(body: Body, number: World["number"]): void {
    if (!number.radius) return;
    const across = body.x - number.x;
    const free = body.reach + number.reach;
    const dx = Math.abs(across) <= free ? 0 : across - Math.sign(across) * free;
    const dy = body.y - number.y;
    const distance = Math.hypot(dx, dy);
    const over = body.radius + number.radius - distance;
    if (over <= 0) return;
    const [nx, ny] = distance > 0.01 ? [dx / distance, dy / distance] : [0, body.phase > 0.5 ? 1 : -1];
    const push = Math.min(over * 0.5, MAX_PUSH);
    body.x += nx * push;
    body.y += ny * push;
  }

  private reportHit(body: Body, edge: "you" | "job", nx: number, ny: number): void {
    const speed = body.vx * nx + body.vy * ny;
    if (speed > 70) this.hits.push({ edge, angle: Math.atan2(ny, nx), strength: Math.min(speed / 70, 12) });
  }
}

/** Fills a zone like seeds in a sunflower, so that labels start spread out and not in one pile. */
export function startingPlaces(count: number, zone: Zone, pair: Pair): Point[] {
  const home = homeOf(zone, pair);
  const across = pair.axis + Math.PI / 2;
  // A crescent is long and thin, a lens is wide.
  const [long, short] = zone === "both" ? [pair.radius * 0.62, Math.max(40, pair.lensWidth * 0.36)] : [pair.radius * 0.7, pair.radius * 0.22];
  return Array.from({ length: count }, (_, index) => {
    const share = Math.sqrt((index + 0.6) / count);
    const angle = index * 2.39996 + (zone === "job" ? 1 : 0);
    const [u, v] = [Math.cos(angle) * share * long, Math.sin(angle) * share * short];
    return { x: home.x + Math.cos(across) * u + Math.cos(pair.axis) * v, y: home.y + Math.sin(across) * u + Math.sin(pair.axis) * v };
  });
}
