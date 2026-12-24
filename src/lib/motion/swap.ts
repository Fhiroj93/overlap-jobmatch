/** A spring that goes a little too far and comes back, written down as an easing curve so that the browser can run it alone. */
const SPRING = "linear(0, 0.009, 0.035 2.1%, 0.141 4.4%, 0.723 12.9%, 0.938 16.7%, 1.017, 1.077 20.4%, 1.103 24.3%, 1.094 26.7%, 1.007 37.1%, 0.991 44%, 1.001 60%, 1)";

/** Remembers where things are, and when the order changes lets them travel to their new places instead of jumping. */
export class Swap {
  private places = new Map<string, { x: number; y: number }>();

  constructor(private readonly root: HTMLElement) {}

  /** Call this after every render. Elements that should travel carry data-move with a name that stays the same. */
  play(): void {
    const frame = this.root.getBoundingClientRect();
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = new Map<string, { x: number; y: number }>();
    for (const element of this.root.querySelectorAll<HTMLElement>("[data-move]")) {
      const name = element.dataset.move ?? "";
      // The place without the travel that may still be running.
      const running = element.getAnimations().filter((animation) => animation.id === "swap");
      const seen = running.length ? element.getBoundingClientRect() : null;
      for (const animation of running) animation.cancel();
      const place = element.getBoundingClientRect();
      const here = { x: place.left - frame.left, y: place.top - frame.top };
      const before = seen ? { x: seen.left - frame.left, y: seen.top - frame.top } : this.places.get(name);
      next.set(name, here);
      if (!before || calm) continue;
      const [x, y] = [before.x - here.x, before.y - here.y];
      if (Math.abs(x) + Math.abs(y) < 1) continue;
      element.animate([{ translate: `${x}px ${y}px` }, { translate: "0 0" }], { duration: 900, easing: SPRING, id: "swap" });
    }
    this.places = next;
  }
}
