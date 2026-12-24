import type { Pair } from "@/lib/overlap/geometry";
import { growing, NOWHERE, type Label } from "./label";

/** The second copy of a shared skill. It starts on the other disc and melts into its partner in the lens. */
interface Twin {
  label: Label;
  partner: string;
  age: number;
}

/** A skill that both sides have is there twice at first, once in each disc. This is what "a match" looks like when it happens. */
export class LabelTwins {
  private twins: Twin[] = [];

  constructor(private readonly layer: HTMLElement) {}

  get labels(): Label[] {
    return this.twins.map((twin) => twin.label);
  }

  /** True until the first copies have found each other. */
  get areFlying(): boolean {
    return this.twins.some((twin) => !twin.label.body.ghost);
  }

  /** True while this skill is still looking for its other half. */
  has(id: string): boolean {
    return this.twins.some((twin) => twin.partner === id && !twin.label.body.ghost);
  }

  /** The visitor was faster and has already put the skill somewhere else. */
  leave(id: string): void {
    for (const twin of this.twins) if (twin.partner === id) twin.label.element.remove();
    this.twins = this.twins.filter((twin) => twin.partner !== id);
  }

  add(label: Label): void {
    const element = label.element.cloneNode(true) as HTMLElement;
    element.removeAttribute("data-label");
    element.setAttribute("aria-hidden", "true");
    element.tabIndex = -1;
    this.layer.append(element);
    const body = { ...label.body, id: `${label.body.id}:twin`, phase: (label.body.phase + 0.5) % 1 };
    this.twins.push({ partner: label.body.id, age: 0, label: { ...label, element, body, tilt: 0, drawn: NOWHERE, size: growing() } });
  }

  /** As soon as the lens is wide enough the two copies swim to each other and become one. */
  melt(seconds: number, pair: Pair, partners: ReadonlyMap<string, Label>): void {
    this.twins = this.twins.filter((twin) => {
      twin.age += seconds;
      const mine = partners.get(twin.partner);
      if (!mine) return void twin.label.element.remove();
      if (pair.lensWidth < pair.radius * 0.62 && twin.age < 0.8) return true;
      const [a, b] = [mine.body, twin.label.body];
      if (!b.ghost) {
        a.zone = b.zone = "both";
        a.anchor = b.anchor = mine.place;
        b.ghost = true;
      }
      // The copy runs after its partner, wherever the crowd pushes it.
      const follow = 1 - Math.exp(-13 * seconds);
      b.x += (a.x - b.x) * follow;
      b.y += (a.y - b.y) * follow;
      if (Math.hypot(b.x - a.x, b.y - a.y) > mine.height * 0.55 && twin.age < 1.5) return true;
      mine.size.velocity += 7;
      twin.label.element.remove();
      return false;
    });
  }

  drop(): void {
    for (const twin of this.twins) twin.label.element.remove();
    this.twins = [];
  }
}
