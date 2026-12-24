import type { Pair, Point } from "@/lib/overlap/geometry";
import type { Label } from "./label";
import { zoneAt, type Zone } from "./label-physics";
import { clamp } from "./spring";

interface Drag {
  label: Label;
  pointer: number;
  grab: Point;
  start: Point;
  moved: boolean;
  trail: { x: number; y: number; at: number }[];
}

interface HandHost {
  find(event: Event): Label | undefined;
  /** The discs as they are now. */
  pair(): Pair | null;
  /** The label is over another zone, or it was let go (`done`). */
  onCarry(label: Label, zone: Zone, done: boolean): void;
  onWake(): void;
}

const DRAG_STARTS_AFTER = 5;

/** Catching, carrying and throwing labels with a mouse, a finger or a pen. */
export class LabelHand {
  private drag: Drag | null = null;
  private readonly listeners: [string, (event: PointerEvent) => void][];

  constructor(
    private readonly layer: HTMLElement,
    private readonly host: HandHost,
  ) {
    this.listeners = [
      ["pointerdown", this.onDown],
      ["pointermove", this.onMove],
      ["pointerup", this.onUp],
      ["pointercancel", this.onUp],
      ["pointerover", this.onHover],
      ["pointerout", this.onHover],
    ];
    for (const [name, listener] of this.listeners) layer.addEventListener(name, listener as EventListener);
    layer.addEventListener("click", this.onClick, true);
  }

  destroy(): void {
    for (const [name, listener] of this.listeners) this.layer.removeEventListener(name, listener as EventListener);
    this.layer.removeEventListener("click", this.onClick, true);
  }

  private onHover = (event: PointerEvent): void => {
    const label = this.host.find(event);
    if (label && event.pointerType === "mouse") label.body.calm = event.type === "pointerover";
  };

  private point(event: PointerEvent): Point {
    const place = this.layer.getBoundingClientRect();
    return { x: event.clientX - place.left, y: event.clientY - place.top };
  }

  private onDown = (event: PointerEvent): void => {
    const label = this.host.find(event);
    if (!label || event.button !== 0 || this.drag) return;
    const at = this.point(event);
    label.element.setPointerCapture(event.pointerId);
    this.drag = { label, pointer: event.pointerId, grab: { x: label.body.x - at.x, y: label.body.y - at.y }, start: at, moved: false, trail: [] };
  };

  private onMove = (event: PointerEvent): void => {
    const { drag } = this;
    const pair = this.host.pair();
    if (!drag || !pair || event.pointerId !== drag.pointer) return;
    const at = this.point(event);
    if (!drag.moved && Math.hypot(at.x - drag.start.x, at.y - drag.start.y) < DRAG_STARTS_AFTER) return;
    const { body, element } = drag.label;
    if (!drag.moved) {
      drag.moved = true;
      body.held = true;
      element.dataset.held = "";
    }
    drag.trail.push({ ...at, at: event.timeStamp });
    if (drag.trail.length > 6) drag.trail.shift();
    const [first, last] = [drag.trail[0], drag.trail[drag.trail.length - 1]];
    const time = Math.max(0.016, (last.at - first.at) / 1000);
    body.vx = clamp((last.x - first.x) / time, -1500, 1500);
    body.vy = clamp((last.y - first.y) / time, -1500, 1500);
    body.x = at.x + drag.grab.x;
    body.y = at.y + drag.grab.y;
    this.host.onCarry(drag.label, zoneAt(body.x, body.y, pair), false);
    this.host.onWake();
  };

  private onUp = (event: PointerEvent): void => {
    const { drag } = this;
    const pair = this.host.pair();
    if (!drag || event.pointerId !== drag.pointer) return;
    if (!drag.moved) {
      this.drag = null;
      return;
    }
    const { label } = drag;
    const { body, element } = label;
    const lately = event.timeStamp - (drag.trail.at(-1)?.at ?? 0) < 90;
    if (!lately) body.vx = body.vy = 0;
    body.held = false;
    delete element.dataset.held;
    // A quick flick counts too: the label lands where it is flying to.
    const landing = { x: body.x + body.vx * 0.16, y: body.y + body.vy * 0.16 };
    // A skill that nobody asks for swims back to its own side.
    const stays = label.asked || (pair !== null && zoneAt(landing.x, landing.y, pair) === "you");
    label.chosen = stays ? landing : null;
    body.anchor = stays ? landing : label.place;
    if (pair) this.host.onCarry(label, zoneAt(landing.x, landing.y, pair), true);
    this.host.onWake();
    // The click that follows a drag is not a click. It is swallowed in onClick.
    setTimeout(() => (this.drag = null), 0);
  };

  private onClick = (event: MouseEvent): void => {
    if (!this.drag?.moved) return;
    event.preventDefault();
    event.stopPropagation();
  };
}
