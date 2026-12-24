import type { Pair, Point } from "@/lib/overlap/geometry";
import type { StageView } from "./ink-stage";
import { clamp, mix, mixLog } from "./spring";

type Side = "you" | "job";

interface Word {
  element: HTMLElement;
  side: Side;
  /** The middle of the word where the layout puts it, without any transform. */
  home: Point;
  width: number;
  height: number;
}

/** Adds up the offsets from an element to the stage. Transforms do not count, which is what we want here. */
function placeIn(root: HTMLElement, element: HTMLElement): Point {
  const place = { x: element.offsetWidth / 2, y: element.offsetHeight / 2 };
  for (let at: HTMLElement | null = element; at && at !== root; at = at.offsetParent as HTMLElement | null) {
    place.x += at.offsetLeft;
    place.y += at.offsetTop;
  }
  return place;
}

/** "You" and "Job": as large as a poster in the editor, then small names beside their discs. */
export class BigWords {
  private words: Word[] = [];
  private view: StageView = "edit";
  /** Where the words stood on the screen when the visitor left the editor. */
  private readonly start = new Map<Side, Point>();

  constructor(private readonly root: HTMLElement) {}

  read(view: StageView): void {
    this.view = view;
    this.words = [...this.root.querySelectorAll<HTMLElement>(`[data-word][data-in="${view}"]`)].map((element) => ({
      element,
      side: element.dataset.word === "job" ? "job" : "you",
      home: view === "match" ? { x: element.offsetWidth / 2, y: element.offsetHeight / 2 } : placeIn(this.root, element),
      width: element.offsetWidth,
      height: element.offsetHeight,
    }));
  }

  move(discs: Pair, open: number, flood: number, scrolled: number): void {
    const upright = discs.axis > 0;
    for (const word of this.words) {
      const sign = word.side === "you" ? -1 : 1;
      const disc = discs[word.side];
      const scale = (discs.radius * (upright ? 0.17 : 0.22)) / word.height;
      const corner = discs.radius * (upright ? 0.7 : 0.72);
      const goal = {
        x: disc.x + sign * (corner + (word.width * scale) / 2),
        y: disc.y + (upright ? sign : -1) * (corner + word.height * scale * 0.35),
      };
      const inFlow = this.view === "edit";
      if (inFlow) this.start.set(word.side, { x: word.home.x, y: word.home.y - scrolled });
      const from = this.start.get(word.side) ?? goal;
      const natural = inFlow ? from : word.home;
      if (inFlow && open <= 0) {
        word.element.style.transform = "";
        continue;
      }
      const [x, y] = [mix(from.x, goal.x, open) - natural.x, mix(from.y, goal.y, open) - natural.y];
      word.element.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${mixLog(1, scale, open).toFixed(4)})`;
      word.element.style.opacity = flood > 0 ? String(clamp(1 - flood * 4, 0, 1)) : "";
    }
  }
}
