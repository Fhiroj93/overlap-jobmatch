import type { Pair } from "@/lib/overlap/geometry";
import type { Box } from "@/lib/overlap/poses";
import { BigWords } from "./big-words";
import { InkStage, type StageFrame, type StageView } from "./ink-stage";
import type { Sides } from "@/lib/overlap/compose";
import { LabelField } from "./label-field";
import type { World, Zone } from "./label-physics";
import { clamp } from "./spring";

export interface StageHandlers {
  onCarry(id: string, zone: Zone, done: boolean): void;
  /** Tells React how much room the discs have, so that it can choose how many labels fit. */
  onRoom(box: Box, axis: number): void;
}

/** When to show, in seconds after the start, that a missing skill can be pulled into the lens. */
const HINTS = [4.2, 10];
/** The number may take this share of the lens. With one disc above the other the lens is flat, and labels need rows above and below it. */
const NUMBER_SHARE = { wide: 0.89, flat: 0.46 };

/**
 * Everything that moves on the first screen: the discs, the labels inside them, the number in the lens and the two big words.
 * React renders the elements and marks them with data attributes. This class finds them and moves them.
 */
export class MatchStage {
  private readonly ink: InkStage;
  private readonly screen: HTMLElement;
  private readonly words: BigWords;
  private view: StageView = "edit";
  private field: LabelField | null = null;
  private layer: HTMLElement | null = null;
  private number: HTMLElement | null = null;
  private button: HTMLElement | null = null;
  private editor: HTMLElement | null = null;
  /** What the camera saw when the visitor pressed the button. */
  private start: Pair | null = null;
  private seen: Pair | null = null;
  private burstWaits = false;
  /** Seconds since the labels came out. Used to show once what can be done with them. */
  private watched = 0;
  private hints = 0;
  private rest: Pair;
  private shown = -1;
  private flood = "";
  private numberSize = { width: 0, height: 0 };
  /** The match that the number counts up to. */
  private goal = 0;

  constructor(
    private readonly root: HTMLElement,
    private readonly handlers: StageHandlers,
  ) {
    const screen = root.querySelector<HTMLElement>("[data-screen]");
    const canvas = root.querySelector("canvas");
    if (!screen || !canvas) throw new Error("The stage needs a screen and a canvas.");
    this.screen = screen;
    this.words = new BigWords(root);
    this.ink = new InkStage({ root, screen, canvas, onFrame: this.onFrame, onLayout: this.onLayout, onMeet: () => (root.dataset.met = "") });
    this.rest = this.ink.restingPair();
    this.words.read("edit");
    this.ink.drawNow();
    screen.addEventListener("pointermove", this.onVisitor, { passive: true });
    window.addEventListener("scroll", this.onVisitor, { passive: true });
    // From here on the canvas is the picture, and the plain CSS version is switched off.
    root.dataset.ink = "";
  }

  edit(live: number): void {
    if (this.view === "match") {
      this.field?.destroy();
      this.field = null;
      this.layer = null;
      this.number = null;
      this.start = null;
      this.view = "edit";
      delete this.root.dataset.met;
    }
    this.button = this.root.querySelector("[data-go]");
    this.words.read("edit");
    this.ink.showEditor(live);
  }

  /** The first call plays the big move from the halves to the discs. After that the discs only slide to the new match. */
  match(fraction: number): void {
    const first = this.view === "edit";
    this.view = "match";
    this.start ??= this.seen;
    const number = this.root.querySelector<HTMLElement>("[data-number]");
    // A new element starts with 0 again.
    if (number !== this.number) this.shown = -1;
    this.number = number;
    this.editor = this.root.querySelector("[data-editor]");
    this.words.read("match");
    this.ink.showMatch(fraction);
    this.goal = fraction;
    this.rest = this.ink.restingPair();
    this.screen.style.setProperty("--r", `${this.rest.radius.toFixed(1)}px`);
    this.measureNumber();
    const layer = this.root.querySelector<HTMLElement>("[data-labels]");
    if (layer && this.layer !== layer) {
      this.field?.destroy();
      this.layer = layer;
      this.field = new LabelField(layer, {
        onCarry: (id, zone, done) => {
          this.handlers.onCarry(id, zone, done);
          if (done && this.ink.isCalm) this.settle();
        },
        onHit: ({ edge, angle, strength }) => this.ink.edges[edge].hit(angle, strength),
        onWake: () => this.ink.wake(),
      });
    }
    this.field?.sync(this.rest, this.restingNumber(), this.sides);
    if (this.ink.isCalm) this.settle();
    else if (first && layer) {
      this.burstWaits = true;
      layer.style.visibility = "hidden";
    }
    if (first) this.ink.drawNow();
  }

  leanTo(side: number): void {
    this.ink.leanTo(side);
  }

  destroy(): void {
    this.screen.removeEventListener("pointermove", this.onVisitor);
    window.removeEventListener("scroll", this.onVisitor);
    delete this.root.dataset.ink;
    this.field?.destroy();
    this.ink.destroy();
  }

  private onVisitor = (): void => {
    if (!this.field) return;
    this.field.stir();
    this.ink.wake();
  };

  /** Labels may look over the edge of a disc, but not out of the screen or into the words beside it. */
  private get sides(): Sides {
    const { left, width } = this.ink.room.box;
    return { left: left - 8, right: left + width + 8 };
  }

  private arrange(): void {
    this.field?.arrange(this.rest, this.restingNumber(), this.sides);
    if (this.ink.isCalm) this.settle();
  }

  /** For people who prefer less motion: after every change the labels are in their places at once. */
  private settle(): void {
    this.field?.settle({ pair: this.rest, number: this.numberBox(this.rest) });
  }

  private onLayout = (): void => {
    const before = this.rest;
    this.rest = this.ink.restingPair();
    this.screen.style.setProperty("--r", `${this.rest.radius.toFixed(1)}px`);
    this.words.read(this.view);
    this.measureNumber();
    this.field?.follow(before, this.rest);
    this.field?.measureAll();
    this.arrange();
    const { box, axis } = this.ink.room;
    this.handlers.onRoom(box, axis);
  };

  private onFrame = (frame: StageFrame): boolean => {
    const { base, pair, discs, open, flood, fraction, scrolled } = frame;
    this.seen = pair;
    this.words.move(discs, open, flood, scrolled);
    if (this.view === "edit") {
      this.moveButton();
      return false;
    }
    this.setFlood(flood);
    this.shrinkEditor(base, open);
    this.moveNumber(base, pair, fraction, open, flood);
    if (!this.field) return false;
    if (this.burstWaits) {
      // The papers have shrunk to the point where the discs meet. That is where the labels come from.
      if (open < 0.93) return true;
      this.field.burst(base.lens, base);
      this.burstWaits = false;
      this.watched = this.hints = 0;
      if (this.layer) this.layer.style.visibility = "";
    }
    this.moveCamera(base, pair, flood);
    this.watched += frame.seconds;
    if (this.hints < HINTS.length && this.watched > HINTS[this.hints] && flood === 0) {
      this.hints = this.field.hint() ? this.hints + 1 : HINTS.length;
    }
    // Labels that have flown off the page do not need to be moved.
    return flood < 0.6 && this.field.frame({ pair: base, number: this.numberBox(base) }, frame.seconds, frame.now) && !this.ink.isCalm;
  };

  /** The lens gives way when one side is in use, and the button in it goes along. */
  private moveButton(): void {
    if (!this.button) return;
    const { x, y } = this.ink.lensShift;
    this.button.style.transform = Math.abs(x) + Math.abs(y) > 0.05 ? `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)` : "";
  }

  private setFlood(flood: number): void {
    const value = flood.toFixed(3);
    if (value !== this.flood) this.screen.style.setProperty("--flood", (this.flood = value));
  }

  /** Scrolling on brings the camera closer. Labels and number move with the discs, and fade. */
  private moveCamera(base: Pair, pair: Pair, flood: number): void {
    if (!this.layer) return;
    const zoom = pair.radius / base.radius;
    const [x, y] = [pair.lens.x - base.lens.x * zoom, pair.lens.y - base.lens.y * zoom];
    this.layer.style.transform = flood > 0.001 ? `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${zoom.toFixed(4)})` : "";
    this.layer.style.opacity = flood > 0.001 ? String(clamp(1.15 - flood * 2.6, 0, 1)) : "";
  }

  /** The papers are part of the picture, so they get smaller with it, until they are gone between the two discs. */
  private shrinkEditor(pair: Pair, open: number): void {
    if (!this.editor?.isConnected || !this.start) return;
    const zoom = pair.radius / this.start.radius;
    const [x, y] = [pair.lens.x - this.start.lens.x * zoom, pair.lens.y - this.start.lens.y * zoom];
    this.editor.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${zoom.toFixed(4)})`;
    this.editor.style.opacity = String(clamp((0.97 - open) * 7, 0, 1));
  }

  private numberScale(pair: Pair, width = this.numberSize.width): number {
    const { height } = this.numberSize;
    if (!width) return 0;
    const share = pair.axis ? (pair.lensWidth * NUMBER_SHARE.flat) / height : (pair.lensWidth * NUMBER_SHARE.wide) / width;
    return clamp(share, 0, 1) * (pair.radius / this.rest.radius);
  }

  /** The room the number needs when everything has come to rest. While it still counts up from 0, it has fewer digits than at the end. */
  private restingNumber(): { width: number; height: number } {
    const digits = String(Math.round(this.goal * 100)).length / String(Math.max(0, this.shown)).length;
    const width = this.numberSize.width * digits;
    const scale = this.numberScale(this.rest, width);
    const gain = this.number?.querySelector<HTMLElement>("[data-gain]")?.offsetWidth ?? 0;
    return { width: (width + gain * 2) * scale + 40, height: this.numberSize.height * scale + 10 };
  }

  private numberBox(pair: Pair): World["number"] {
    const scale = this.numberScale(pair);
    const radius = (this.numberSize.height / 2) * scale;
    return { x: pair.lens.x, y: pair.lens.y, reach: Math.max(0, (this.numberSize.width / 2) * scale - radius), radius };
  }

  private moveNumber(base: Pair, pair: Pair, fraction: number, open: number, flood: number): void {
    if (!this.number) return;
    // 0.225 * 100 is 22.499999999999996, so round away the noise first. The sum below the discs says 23.
    const value = Math.round(Math.round(fraction * 1e6) / 1e4);
    if (value !== this.shown) {
      const digits = String(this.shown).length !== String(value).length;
      this.shown = value;
      const text = this.number.querySelector("[data-value]");
      if (text) text.textContent = String(value);
      if (digits) this.measureNumber();
    }
    const scale = this.numberScale(base) * (pair.radius / base.radius) * clamp((open - 0.9) * 10, 0, 1);
    this.number.style.opacity = flood > 0.001 ? String(clamp(1.3 - flood * 2.4, 0, 1)) : "";
    this.number.style.transform = `translate(${pair.lens.x.toFixed(2)}px, ${pair.lens.y.toFixed(2)}px) translate(-50%, -50%) scale(${scale.toFixed(4)})`;
  }

  private measureNumber(): void {
    if (this.number) this.numberSize = { width: this.number.offsetWidth, height: this.number.offsetHeight };
  }
}
