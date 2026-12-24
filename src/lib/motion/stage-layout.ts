import type { Point } from "@/lib/overlap/geometry";
import type { Box, Size } from "@/lib/overlap/poses";

/** Knows where everything is: the size of the screen, the seam between the halves, the room for the discs, and how far the page is scrolled. */
export class StageLayout {
  size: Size = { width: 0, height: 0 };
  /** The middle of the seam between the two halves, wherever the layout puts it. */
  seam: Point = { x: 0, y: 0 };
  /** The room the two discs have to fit in. */
  box: Box = { left: 0, top: 0, width: 1, height: 1 };
  /** 0: the discs stand beside each other. A quarter turn: one above the other, for tall screens. */
  axis = 0;
  private seamMark: Element | null = null;
  private place = { top: 0, bottom: 0 };

  constructor(
    private readonly root: HTMLElement,
    private readonly screen: HTMLElement,
  ) {}

  /** How far the page has been scrolled past the top of the stage, in pixels. */
  get scrolled(): number {
    return Math.max(0, -this.place.top);
  }

  /** How much of the stage is still below the screen, in screens. */
  get left(): number {
    return (this.place.bottom - this.size.height) / this.size.height;
  }

  /** Returns true when the screen has another size than before. */
  measure(): boolean {
    const frame = this.screen.getBoundingClientRect();
    const changed = frame.width !== this.size.width || frame.height !== this.size.height;
    this.size = { width: frame.width, height: frame.height };
    if (!this.seam.x) this.seam = { x: frame.width / 2, y: frame.height / 2 };
    this.axis = matchMedia("(min-width: 820px)").matches ? 0 : Math.PI / 2;
    this.seamMark = this.root.querySelector("[data-seam]");
    const box = this.root.querySelector("[data-disc-box]")?.getBoundingClientRect();
    if (box?.width) this.box = { left: box.left - frame.left, top: box.top - frame.top, width: box.width, height: box.height };
    this.readPlace();
    return changed;
  }

  /** Called once per scroll and not once per frame, because asking for a position makes the browser work. */
  readPlace(): void {
    const { top, bottom } = this.root.getBoundingClientRect();
    this.place = { top, bottom };
    if (!this.seamMark?.isConnected) return;
    const screen = this.screen.getBoundingClientRect();
    const mark = this.seamMark.getBoundingClientRect();
    this.seam = { x: mark.left + mark.width / 2 - screen.left, y: this.axis ? mark.top + mark.height / 2 - screen.top : this.size.height / 2 };
  }
}
