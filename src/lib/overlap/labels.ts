import type { Comparison } from "@/lib/match/score";
import { afterChange, isIn, type Change, type ItemState } from "@/lib/match/what-if";
import type { Zone } from "@/lib/motion/label-physics";

export interface StageLabel {
  id: string;
  text: string;
  zone: Zone;
  /** "ask": the advert wants it. "extra": only the résumé has it. */
  kind: "ask" | "extra";
  /** Must-haves are printed solid, nice-to-haves as a tint, extras as plain words. */
  tone: "solid" | "tint" | "plain";
  /** 2 is the largest. The more the advert stresses a skill, the larger its label. */
  size: 0 | 1 | 2;
  state: ItemState | "extra";
}

/** Text sizes in pixels, smallest first. They are used to guess how much room a label needs before it is drawn. */
const TEXT_SIZE = { wide: [16, 19, 24], narrow: [13.5, 15, 17.5] } as const;
/** Labels may cover this share of their zone. More than that and nobody can read or catch them. */
const CROWDED = { both: 0.46, side: 0.5 } as const;
const MOST = { you: 9, both: 12, job: 12 } as const;

export interface Room {
  radius: number;
  /** The match for which the labels were chosen. It does not follow every "what if", or labels would come and go in the hand. */
  fraction: number;
  narrow: boolean;
}

function roomFor(label: StageLabel, narrow: boolean): number {
  const text = TEXT_SIZE[narrow ? "narrow" : "wide"][label.size];
  const [width, height] = [label.text.length * text * 0.56 + text * 1.3, text * 1.95];
  return (width + 8) * (height + 8);
}

/** Every label, the most important ones first. */
export function allLabels(comparison: Comparison, change: Change): StageLabel[] {
  const after = afterChange(comparison.items, change);
  const heaviest = Math.max(1, ...comparison.items.map((item) => item.requirement.weight));
  const asked = comparison.items
    .map((item): StageLabel & { weight: number } => {
      const { requirement } = item;
      const state = after.get(requirement.id)?.state ?? "missing";
      const share = requirement.weight / heaviest;
      return {
        id: requirement.id,
        text: requirement.label,
        zone: isIn(state) ? "both" : "job",
        kind: "ask",
        tone: requirement.importance === "must" ? "solid" : "tint",
        size: share > 0.8 ? 2 : share > 0.45 ? 1 : 0,
        state,
        weight: requirement.weight,
      };
    })
    .sort((a, b) => b.weight - a.weight)
    .map(({ weight, ...label }) => (void weight, label));
  const extras = comparison.extras.map((name): StageLabel => ({ id: `extra:${name}`, text: name, zone: "you", kind: "extra", tone: "plain", size: 1, state: "extra" }));
  return [...asked, ...extras];
}

/** The labels that fit into the discs. The rest are in the lists further down, so nothing is lost. */
export function chooseLabels(labels: readonly StageLabel[], room: Room): { shown: Set<string>; left: Record<Zone, number> } {
  const disc = Math.PI * room.radius ** 2;
  const number = (room.radius * 0.62) ** 2;
  const free: Record<Zone, number> = {
    you: disc * (1 - room.fraction) * CROWDED.side,
    both: Math.max(0, disc * room.fraction - number) * CROWDED.both,
    job: disc * (1 - room.fraction) * CROWDED.side,
  };
  const count: Record<Zone, number> = { you: 0, both: 0, job: 0 };
  const left: Record<Zone, number> = { you: 0, both: 0, job: 0 };
  const shown = new Set<string>();
  // A few labels are always there, even in a very thin crescent: they look over its edge. A phone has less room for that.
  const least = room.narrow && room.fraction > 0.84 ? 2 : 3;
  for (const label of labels) {
    const { zone } = label;
    const needed = roomFor(label, room.narrow);
    if (count[zone] < MOST[zone] && (count[zone] < least || needed <= free[zone])) {
      shown.add(label.id);
      count[zone]++;
      free[zone] -= needed;
    } else left[zone]++;
  }
  return { shown, left };
}
