import type { Pair, Point } from "@/lib/overlap/geometry";
import type { SoftEdge } from "./soft-edge";
import { clamp } from "./spring";

type Rgb = readonly [number, number, number];

interface Inks {
  you: Rgb;
  job: Rgb;
  both: Rgb;
  deepYou: Rgb;
  deepJob: Rgb;
}

const NAMES = { you: "--ink-you", job: "--ink-job", both: "--ink-both", deepYou: "--fill-you", deepJob: "--fill-job" } as const;
const POINTS = 180;

const parse = (hex: string): Rgb => {
  const value = Number.parseInt(hex.trim().slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};
const css = (from: Rgb, to: Rgb, share: number) => `rgb(${from.map((part, index) => Math.round(part + (to[index] - part) * share)).join(" ")})`;

/**
 * Draws the two discs and their lens. The lens is its own shape in its own colour: the yellow disc cuts it out of the pink one.
 * A blend mode would look right on white paper and wrong on a dark page.
 */
export class InkPainter {
  private readonly context: CanvasRenderingContext2D;
  private inks: Inks;
  private width = 0;
  private height = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot draw on a canvas.");
    this.context = context;
    this.inks = this.readInks();
  }

  /** The colours live in the style sheet. Call this after the theme has changed. */
  refreshInks(): void {
    this.inks = this.readInks();
  }

  resize(width: number, height: number): void {
    const density = Math.min(window.devicePixelRatio || 1, 2);
    this.width = width;
    this.height = height;
    this.canvas.width = Math.round(width * density);
    this.canvas.height = Math.round(height * density);
    this.context.setTransform(density, 0, 0, density, 0, 0);
  }

  paint(pair: Pair, glow: number, edges: { you: SoftEdge; job: SoftEdge }): void {
    const { context, inks } = this;
    const share = clamp(glow, 0, 1);
    context.clearRect(0, 0, this.width, this.height);
    const you = this.outline(pair.you, pair.radius, edges.you);
    const job = this.outline(pair.job, pair.radius, edges.job);
    context.fillStyle = css(inks.deepYou, inks.you, share);
    context.fill(you);
    context.fillStyle = css(inks.deepJob, inks.job, share);
    context.fill(job);
    if (pair.lensWidth <= 0 && edges.you.isCalm && edges.job.isCalm) return;
    context.save();
    context.clip(you);
    context.fillStyle = css(inks.both, inks.both, 1);
    context.fill(job);
    context.restore();
  }

  private outline(centre: Point, radius: number, edge: SoftEdge): Path2D {
    const path = new Path2D();
    if (edge.isCalm || radius > 1200) {
      path.arc(centre.x, centre.y, radius, 0, Math.PI * 2);
      return path;
    }
    for (let index = 0; index < POINTS; index++) {
      const angle = (index / POINTS) * Math.PI * 2;
      const reach = radius + edge.at(angle);
      path.lineTo(centre.x + Math.cos(angle) * reach, centre.y + Math.sin(angle) * reach);
    }
    path.closePath();
    return path;
  }

  private readInks(): Inks {
    const style = getComputedStyle(this.canvas);
    return Object.fromEntries(Object.entries(NAMES).map(([key, name]) => [key, parse(style.getPropertyValue(name) || "#000000")])) as unknown as Inks;
  }
}
