import type { Point } from "@/lib/overlap/geometry";
import type { Body, Zone } from "./label-physics";
import { clamp, Spring } from "./spring";

/** One label on the screen: its place in the physics world and the button that React has drawn for it. */
export interface Label {
  body: Body;
  element: HTMLElement;
  width: number;
  height: number;
  /** Grows from 0 when the label appears. */
  size: Spring;
  tilt: number;
  /** An extra label from the advert is asked for, a label from the résumé alone is not. */
  asked: boolean;
  /** Seconds to wait before it appears. */
  delay: number;
  /** Its place in the composition. */
  place: Point | null;
  /** Where the visitor dropped it. From then on this is its place, until it changes sides. */
  chosen: Point | null;
  /** What is on the screen now. Movements that nobody can see are not drawn, which halves the work on a slow phone. */
  drawn: { x: number; y: number; tilt: number; scale: number };
}

export const NOWHERE = { x: Number.NaN, y: 0, tilt: 0, scale: 0 };

/** Every label grows a little too far and settles, like something that is stuck on. */
export const growing = () => new Spring(0, 240, 17);

export function measure(label: Label): void {
  label.width = label.element.offsetWidth;
  label.height = label.element.offsetHeight;
  label.body.radius = label.height / 2;
  label.body.reach = Math.max(0, label.width / 2 - label.body.radius);
}

export function createLabel(id: string, zone: Zone, element: HTMLElement, phase: number): Label {
  const body: Body = { id, zone, x: 0, y: 0, vx: 0, vy: 0, reach: 0, radius: 0, held: false, calm: false, phase, anchor: null };
  const label: Label = { body, element, width: 0, height: 0, size: growing(), tilt: 0, asked: element.dataset.kind !== "extra", delay: 0, place: null, chosen: null, drawn: NOWHERE };
  label.size.target = 1;
  measure(label);
  return label;
}

/** Moves the button to where its body is. It leans into its movement. */
export function drawLabel(label: Label, seconds: number): void {
  const { body, element, size, drawn } = label;
  if (label.delay > 0) label.delay -= seconds;
  else size.step(seconds);
  const lean = clamp(body.vx * 0.011, -9, 9);
  label.tilt += (lean - label.tilt) * (1 - Math.exp(-9 * seconds));
  const { tilt } = label;
  const scale = Math.max(0, size.value) * (body.held ? 1.08 : 1);
  if (Math.abs(drawn.x - body.x) + Math.abs(drawn.y - body.y) < 0.16 && Math.abs(drawn.tilt - tilt) < 0.1 && Math.abs(drawn.scale - scale) < 0.003) return;
  label.drawn = { x: body.x, y: body.y, tilt, scale };
  element.style.transform = `translate3d(${(body.x - label.width / 2).toFixed(2)}px, ${(body.y - label.height / 2).toFixed(2)}px, 0) rotate(${tilt.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
}
