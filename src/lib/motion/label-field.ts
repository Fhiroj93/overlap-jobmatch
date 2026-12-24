import { compose, type Sides } from "@/lib/overlap/compose";
import type { Pair, Point } from "@/lib/overlap/geometry";
import { createLabel, drawLabel, measure, NOWHERE, type Label } from "./label";
import { LabelHand } from "./label-hand";
import { LabelPhysics, homeOf, startingPlaces, type Hit, type World, type Zone } from "./label-physics";
import { LabelTwins } from "./label-twins";
import { clamp } from "./spring";

export interface FieldHandlers {
  /** The visitor carried a label into another zone. `done` is false while it is still in the hand. */
  onCarry(id: string, zone: Zone, done: boolean): void;
  onHit(hit: Hit): void;
  onWake(): void;
}

interface NumberSize {
  width: number;
  height: number;
}

/** After this many seconds without a visitor the labels come to rest, and the page stops using the processor. */
const REST_AFTER = 14;

/** The labels inside the discs: real buttons that a physics world moves around. React draws them, this class places them. */
export class LabelField {
  private readonly physics = new LabelPhysics();
  private readonly labels = new Map<string, Label>();
  private readonly twins: LabelTwins;
  private readonly hand: LabelHand;
  private pair: Pair | null = null;
  private born = 0;
  private composed = "";
  private idle = 0;
  /** The visitor has moved a label, so nobody has to show them how. */
  private touched = false;
  /** Counts down after a change. While it runs, the labels hurry to their new places. */
  private hurry = 0;

  constructor(
    private readonly layer: HTMLElement,
    private readonly handlers: FieldHandlers,
  ) {
    this.twins = new LabelTwins(layer);
    this.hand = new LabelHand(layer, {
      find: (event) => {
        const element = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-label]") : null;
        return element ? this.labels.get(element.dataset.label ?? "") : undefined;
      },
      pair: () => this.pair,
      onCarry: (label, zone, done) => this.carry(label, zone, done),
      onWake: () => handlers.onWake(),
    });
  }

  /** Reads the labels that React has drawn. New ones appear, others swim to their new place. */
  sync(pair: Pair, number: NumberSize, sides: Sides): void {
    this.pair ??= pair;
    const fresh: Label[] = [];
    const moved: Label[] = [];
    const seen = new Set<string>();
    for (const element of this.elements()) {
      const id = element.dataset.label ?? "";
      const zone = (element.dataset.zone ?? "you") as Zone;
      seen.add(id);
      const known = this.labels.get(id);
      if (!known) {
        const label = createLabel(id, zone, element, (this.born++ * 0.618034) % 1);
        this.labels.set(id, label);
        fresh.push(label);
        continue;
      }
      if (known.element !== element) known.drawn = NOWHERE;
      known.element = element;
      measure(known);
      if (this.zoneOf(known) !== zone && !known.body.held) {
        this.twins.leave(id);
        known.chosen = known.place = null;
        moved.push(known);
      }
      if (!this.twins.has(id)) known.body.zone = zone;
    }
    for (const id of [...this.labels.keys()]) if (!seen.has(id)) this.labels.delete(id);
    const wanted = [...this.labels.values()].map((label) => [label.body.id, this.zoneOf(label), label.width, label.chosen?.x, label.chosen?.y].join()).join("|") + pair.lensWidth.toFixed(1) + number.width.toFixed(0);
    if (wanted !== this.composed) {
      this.arrange(pair, number, sides);
      this.stir();
    }
    this.composed = wanted;
    for (const [index, label] of fresh.entries()) this.appear(label, index);
    for (const label of moved) this.send(label);
    this.refresh();
  }

  /** Sets every label like type on a poster. The physics keeps it near that place. */
  arrange(pair: Pair, number: NumberSize, sides: Sides): void {
    // React draws the most important labels first, so the order in the page is the order of importance.
    const order = this.elements().flatMap((element) => this.labels.get(element.dataset.label ?? "") ?? []);
    const sized = order.map((label) => {
      const { body, width, height, place, chosen } = label;
      return { id: body.id, zone: this.zoneOf(label), width, height, at: body.held ? { x: body.x, y: body.y } : (chosen ?? place), chosen: body.held || chosen !== null };
    });
    const places = compose(sized, pair, number, sides);
    for (const label of order) {
      const place = places.get(label.body.id) ?? null;
      if (place && label.place && Math.hypot(place.x - label.place.x, place.y - label.place.y) > 12) this.hurry = Math.max(this.hurry, 0.6);
      label.place = place;
      if (!this.twins.has(label.body.id)) label.body.anchor = place;
    }
  }

  /** The labels burst out of the middle, and shared skills start as two copies, one in each disc. */
  burst(from: Point, pair: Pair): void {
    this.twins.drop();
    this.pair = pair;
    this.hurry = 1.5;
    for (const label of this.labels.values()) {
      const { body } = label;
      const shared = body.zone === "both";
      if (shared) {
        this.twins.add(label);
        body.anchor = null;
      }
      this.throwFrom(label, from, shared ? "you" : body.zone, pair);
    }
    for (const label of this.twins.labels) this.throwFrom(label, from, "job", pair);
    this.refresh();
  }

  /** For people who prefer less motion: everything is in its place at once. */
  settle(world: World): void {
    this.twins.drop();
    this.pair = world.pair;
    const free = [...this.labels.values()].filter((label) => !label.body.held);
    for (const label of free) {
      label.size.jump(1);
      label.delay = label.tilt = 0;
      if (label.place) [label.body.x, label.body.y] = [label.place.x, label.place.y];
    }
    // A label without a place of its own looks for one.
    if (free.some((label) => !label.place)) for (let step = 0; step < 260; step++) this.physics.step({ ...world, drift: 0 }, 1 / 60, 0);
    for (const { body } of this.labels.values()) body.vx = body.vy = 0;
    for (const label of this.labels.values()) drawLabel(label, 0);
  }

  frame(world: World, seconds: number, now: number): boolean {
    this.pair = world.pair;
    // The clock for hurrying starts when the shared skills have found each other. Before that they have no place to hurry to.
    if (!this.twins.areFlying) this.hurry = Math.max(0, this.hurry - seconds);
    this.idle += seconds;
    const drift = clamp((REST_AFTER - this.idle) / 3, 0, 1);
    // The burst first throws the labels out. They start to look for their places a moment later.
    const steps = Math.max(1, Math.ceil(seconds / 0.034));
    for (let step = 0; step < steps; step++) {
      this.physics.step({ ...world, hurry: this.twins.areFlying ? 0 : Math.min(1, this.hurry), drift }, seconds / steps, now);
      for (const hit of this.physics.hits) this.handlers.onHit(hit);
    }
    if (this.twins.labels.length) {
      this.twins.melt(seconds, world.pair, this.labels);
      this.refresh();
    }
    const all = this.all();
    for (const label of all) drawLabel(label, seconds);
    return drift > 0 || this.hurry > 0 || all.length > this.labels.size || all.some(({ body, size }) => body.held || Math.abs(body.vx) + Math.abs(body.vy) > 0.6 || !size.isResting(0.002));
  }

  /** Shows what can be done: the most important missing skill swims to the edge of the lens, knocks and goes back. */
  hint(): boolean {
    const [first] = this.elements().flatMap((element) => this.labels.get(element.dataset.label ?? "") ?? []).filter(({ body, asked }) => asked && body.zone === "job");
    // A visitor who already has the mouse on it is about to catch it.
    if (!first || !this.pair || this.touched || first.body.calm) return false;
    const { body } = first;
    const [dx, dy] = [this.pair.lens.x - body.x, this.pair.lens.y - body.y];
    const way = Math.hypot(dx, dy) || 1;
    body.vx += (dx / way) * way * 2.6;
    body.vy += (dy / way) * way * 2.6;
    first.size.velocity += 4;
    return true;
  }

  /** Somebody is here: the labels float again. */
  stir(): void {
    this.idle = 0;
  }

  /** Moves everything along when the page layout changes, so that labels stay on their discs. */
  follow(before: Pair, after: Pair): void {
    const scale = after.radius / before.radius;
    for (const { body } of this.all()) {
      body.x = after.lens.x + (body.x - before.lens.x) * scale;
      body.y = after.lens.y + (body.y - before.lens.y) * scale;
    }
  }

  measureAll(): void {
    for (const label of this.labels.values()) measure(label);
  }

  destroy(): void {
    this.twins.drop();
    this.hand.destroy();
  }

  /** Where a label belongs. A shared skill on the way to its other half is still on one side, but it belongs to the lens. */
  private zoneOf({ body }: Label): Zone {
    return this.twins.has(body.id) ? "both" : body.zone;
  }

  private elements(): HTMLElement[] {
    return [...this.layer.querySelectorAll<HTMLElement>("[data-label]")];
  }

  private all(): Label[] {
    return [...this.labels.values(), ...this.twins.labels];
  }

  private refresh(): void {
    this.physics.bodies = this.all().map((label) => label.body);
  }

  private appear(label: Label, index: number): void {
    const { body, place } = label;
    const home = place ?? (this.pair ? homeOf(body.zone, this.pair) : { x: 0, y: 0 });
    [body.x, body.y] = [home.x, home.y];
    label.delay = index * 0.02;
    label.element.style.transform = "scale(0)";
    label.drawn = NOWHERE;
  }

  /** The visitor switched a skill on or off. The label flies over, and does not wait for the drift to bring it. */
  private send({ body, place }: Label): void {
    if (!place) return;
    body.vx = clamp((place.x - body.x) * 3.4, -1300, 1300);
    body.vy = clamp((place.y - body.y) * 3.4, -1300, 1300) - 90;
  }

  private throwFrom(label: Label, from: Point, side: Zone, pair: Pair): void {
    const { body } = label;
    const [place] = startingPlaces(1, side, pair);
    const angle = Math.atan2(place.y - from.y, place.x - from.x) + (body.phase - 0.5) * 2.5;
    const speed = 420 + body.phase * 520;
    body.x = from.x + Math.cos(angle) * 14;
    body.y = from.y + Math.sin(angle) * 14;
    body.vx = Math.cos(angle) * speed;
    body.vy = Math.sin(angle) * speed;
    body.zone = side;
    label.size.jump(0);
    label.size.target = 1;
    label.delay = body.phase * 0.1;
  }

  /** Skills from the advert belong in the lens or on the side of the job. Skills that nobody asks for swim home. */
  private carry(label: Label, zone: Zone, done: boolean): void {
    this.touched = true;
    if (!label.asked) {
      if (done) this.handlers.onCarry(label.body.id, zone, true);
      return;
    }
    const wanted: Zone = zone === "you" ? "both" : zone;
    if (wanted === label.body.zone && !done) return;
    label.body.zone = wanted;
    this.handlers.onCarry(label.body.id, wanted, done);
  }
}
