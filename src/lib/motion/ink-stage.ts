import type { Pair, Point } from "@/lib/overlap/geometry";
import { blendPose, discsPose, floodPose, halvesPose, toPair, type Box, type Pose } from "@/lib/overlap/poses";
import { FrameLoop } from "./frame-loop";
import { InkPainter } from "./ink-painter";
import { SoftEdge } from "./soft-edge";
import { clamp, ease, Spring } from "./spring";
import { StageLayout } from "./stage-layout";

export type StageView = "edit" | "match";

export interface StageFrame {
  /** What is drawn now. */
  pair: Pair;
  /** The two discs before the camera moves closer to one of them. Labels live in this picture. */
  base: Pair;
  /** Where the two discs are, or will be once the camera has pulled back. */
  discs: Pair;
  /** 0 = two halves of the screen, 1 = two discs. */
  open: number;
  /** 0 = the discs, 1 = one ink fills the page. */
  flood: number;
  /** The match as it is drawn right now, 0 to 1. */
  fraction: number;
  /** How far the page has been scrolled past the top of the stage. */
  scrolled: number;
  seconds: number;
  now: number;
}

interface StageHost {
  /** The tall element that scrolls past. */
  root: HTMLElement;
  /** The part of it that stays on the screen. */
  screen: HTMLElement;
  canvas: HTMLCanvasElement;
  /** Draws labels, words and numbers. Returns true while something still moves. */
  onFrame(frame: StageFrame): boolean;
  /** The page has another size now. */
  onLayout(): void;
  /** The discs start to slide over each other. */
  onMeet(): void;
}

/** Seconds until the halves have become two discs that touch. */
const PULL_BACK = 1.15;

/**
 * Moves the camera over the two discs: halves of the screen while you fill in the texts, two discs for the result,
 * and one ink over the whole page when you scroll on. It knows nothing about React.
 */
export class InkStage {
  readonly edges = { you: new SoftEdge(), job: new SoftEdge() };
  private readonly loop: FrameLoop;
  private readonly painter: InkPainter;
  private readonly layout: StageLayout;
  private readonly calm = matchMedia("(prefers-reduced-motion: reduce)");
  private readonly fraction = new Spring(0, 46, 9);
  private readonly sizedFor = new Spring(0.5, 46, 13);
  private readonly live = new Spring(0, 60, 9);
  private readonly lean = new Spring(0, 80, 14);
  private readonly opening = new Spring(0, 160, 25);
  private readonly flooding = new Spring(0, 200, 28);
  private readonly cleanUp: (() => void)[] = [];
  private view: StageView = "edit";
  private goal = 0;
  /** Seconds since the start of the big move, or null when it is not running. */
  private meeting: number | null = null;
  private painted = "";
  private wasResting = true;
  private onScreen = true;

  constructor(private readonly host: StageHost) {
    this.painter = new InkPainter(host.canvas);
    this.layout = new StageLayout(host.root, host.screen);
    this.loop = new FrameLoop(this.tick);
    this.measure();
    this.watch();
    this.opening.jump(this.openWanted());
    this.loop.wake();
  }

  /** Shows the result. The first time, the halves pull back, the discs touch and then slide together until they share the match. */
  showMatch(fraction: number): void {
    this.goal = fraction;
    this.measure();
    if (this.view !== "match" && !this.calm.matches) {
      this.meeting = 0;
      this.fraction.jump(0);
      this.sizedFor.jump(fraction);
    } else if (this.calm.matches) {
      this.host.onMeet();
      this.opening.jump(1);
      this.fraction.jump(fraction);
      this.sizedFor.jump(fraction);
    } else if (this.meeting === null) {
      this.fraction.target = fraction;
      this.sizedFor.target = fraction;
    }
    this.view = "match";
    this.loop.wake();
  }

  /** Back to the two halves. `live` is how much the unfinished texts already share. */
  showEditor(live: number): void {
    if (this.view === "match") {
      this.meeting = null;
      this.flooding.jump(0);
      this.goal = 0;
      this.fraction.target = 0;
    }
    this.view = "edit";
    this.live.target = live;
    this.measure();
    this.loop.wake();
  }

  /** The side the visitor works on gets a little more room. -1 is the job, 1 is you. */
  leanTo(side: number): void {
    this.lean.target = this.calm.matches ? 0 : side;
    this.loop.wake();
  }

  wake(): void {
    this.loop.wake();
  }

  /** Draws one frame now, without waiting for the browser to ask for it. */
  drawNow(): void {
    this.tick(0, performance.now());
  }

  /** The middle of the seam and the middle of the lens as it is drawn. They differ a little while one side is in use. */
  get lensShift(): Point {
    const { lens } = this.pose();
    return { x: lens.x - this.layout.seam.x, y: lens.y - this.layout.seam.y };
  }

  /** The box the discs have to fit in, and how they stand: beside each other or one above the other. */
  get room(): { box: Box; axis: number } {
    return { box: this.layout.box, axis: this.layout.axis };
  }

  /** Where the discs come to rest, for anything that has to be laid out before the move is over. */
  restingPair(): Pair {
    const { box, axis } = this.layout;
    return toPair(discsPose(box, axis, this.goal, this.goal), axis);
  }

  get isCalm(): boolean {
    return this.calm.matches;
  }

  destroy(): void {
    this.loop.destroy();
    for (const stop of this.cleanUp) stop();
  }

  private tick = (seconds: number, now: number): boolean => {
    const { axis, scrolled, size } = this.layout;
    if (!size.width) return false;
    const moving = this.advance(seconds);
    const [you, job] = [this.edges.you.step(seconds), this.edges.job.step(seconds)];
    const { base, pair } = this.paint();
    const discs = toPair(this.discs(), axis);
    const busy = this.host.onFrame({ pair, base, discs, open: this.opening.value, flood: this.flooding.value, fraction: clamp(this.fraction.value, 0, 1), scrolled, seconds, now });
    return this.onScreen && (moving || you || job || busy);
  };

  private paint(force = false): { base: Pair; pair: Pair } {
    const { axis, size } = this.layout;
    const seen = this.pose();
    const flood = clamp(this.flooding.value, 0, 1);
    const pose = blendPose(seen, floodPose(size, axis, "you"), ease(flood));
    const pair = toPair(pose, axis);
    // Light spreads out and gets dimmer, so in the dark theme the ink is deep before it reaches the texts.
    const glow = seen.glow * (1 - flood) ** 2;
    // Labels drift all the time, the discs mostly rest. Painting the same picture again would only cost battery.
    const picture = [pair.lens.x, pair.lens.y, pair.radius, pair.lensWidth, pair.axis, glow].map((value) => value.toFixed(2)).join();
    const resting = this.edges.you.isCalm && this.edges.job.isCalm;
    if (force || !resting || !this.wasResting || picture !== this.painted) this.painter.paint(pair, glow, this.edges);
    this.painted = picture;
    this.wasResting = resting;
    return { pair, base: toPair(seen, axis) };
  }

  private advance(seconds: number): boolean {
    if (this.meeting !== null) {
      this.meeting += seconds;
      this.opening.jump(ease(clamp(this.meeting / PULL_BACK, 0, 1)));
      // The discs start to slide just before the camera stops, so the two moves feel like one.
      if (this.meeting > PULL_BACK * 0.86 && this.fraction.target !== this.goal) {
        this.fraction.target = this.goal;
        this.host.onMeet();
      }
      if (this.meeting >= PULL_BACK) this.meeting = null;
    } else {
      this.opening.target = this.openWanted();
      if (this.calm.matches) this.opening.jump(this.opening.target);
    }
    this.flooding.target = this.floodWanted();
    const all = [this.fraction, this.sizedFor, this.live, this.lean, this.opening, this.flooding];
    for (const spring of all) spring.step(seconds);
    return this.meeting !== null || all.some((spring) => !spring.isResting(0.0004));
  }

  private discs(): Pose {
    return discsPose(this.layout.box, this.layout.axis, clamp(this.fraction.value, 0, 1), this.sizedFor.value);
  }

  private pose(): Pose {
    const { size, seam, axis } = this.layout;
    return blendPose(halvesPose(size, seam, axis, this.live.value, this.lean.value), this.discs(), this.opening.value);
  }

  /** Scrolling down from the editor pulls the camera back as well. */
  private openWanted(): number {
    if (this.view === "match") return 1;
    const share = (this.layout.scrolled / this.layout.size.height - 0.12) / 0.7;
    return ease(clamp(share, 0, 1));
  }

  /** The ink fills the page just before the stage leaves the screen. */
  private floodWanted(): number {
    if (this.view !== "match") return 0;
    return clamp(1 - (this.layout.left - 0.06) / 0.58, 0, 1);
  }

  private onScroll = (): void => {
    this.layout.readPlace();
    this.loop.wake();
  };

  private measure(): void {
    if (!this.layout.measure()) return;
    this.painter.resize(this.layout.size.width, this.layout.size.height);
    this.painted = "";
  }

  private watch(): void {
    const { screen } = this.host;
    const resized = new ResizeObserver(() => {
      this.measure();
      this.host.onLayout();
      this.loop.wake();
    });
    resized.observe(screen);
    const seen = new IntersectionObserver(([entry]) => {
      this.onScreen = entry.isIntersecting;
      if (this.onScreen) this.loop.wake();
    });
    seen.observe(screen);
    // The new theme is painted at once, so that it is already right in the picture the browser takes for the page transition.
    const themed = new MutationObserver(() => {
      this.painter.refreshInks();
      this.paint(true);
      this.loop.wake();
    });
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("scroll", this.onScroll, { passive: true });
    this.cleanUp.push(() => resized.disconnect(), () => seen.disconnect(), () => themed.disconnect(), () => window.removeEventListener("scroll", this.onScroll));
  }
}
