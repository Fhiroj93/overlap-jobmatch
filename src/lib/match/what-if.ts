import type { Requirement } from "@/lib/advert/types";
import { shareThrough, type Finding } from "./evidence";

/** One thing the advert asks for, with what the résumé says about it. */
export interface Item {
  requirement: Requirement;
  finding: Finding;
}

/** What the visitor changes by hand on the result page. */
export interface Change {
  /** Requirements they imagine they have learned. */
  learned: ReadonlySet<string>;
  /** Requirements they say they cannot really show. */
  dropped: ReadonlySet<string>;
  /** Their own number of years when we read the dates wrong. */
  years?: number;
}

export const NO_CHANGE: Change = { learned: new Set(), dropped: new Set() };

/** Where a label sits: in the lens, close to it, or on the side of the job. */
export type ItemState = "shared" | "learned" | "covered" | "close" | "missing";

export interface ItemAfter {
  credit: number;
  state: ItemState;
}

/**
 * The credit of every requirement after "what if". Skills come in families: when you learn Jest you also learn unit testing,
 * so the second one moves along ("covered") instead of staying behind as a gap.
 */
export function afterChange(items: readonly Item[], change: Change): Map<string, ItemAfter> {
  const learnedNames = items.filter((item) => change.learned.has(item.requirement.id)).flatMap((item) => item.requirement.options);
  return new Map(
    items.map(({ requirement, finding }): [string, ItemAfter] => {
      if (change.learned.has(requirement.id)) return [requirement.id, { credit: 1, state: "learned" }];
      const own = change.dropped.has(requirement.id) ? 0 : finding.credit;
      const through = learnedNames.length ? shareThrough(learnedNames, requirement) : 0;
      if (through > own) return [requirement.id, { credit: through, state: through >= 0.8 ? "covered" : "close" }];
      if (!own) return [requirement.id, { credit: 0, state: "missing" }];
      return [requirement.id, { credit: own, state: finding.status === "shown" || finding.status === "named" ? "shared" : "close" }];
    }),
  );
}

export const isIn = (state: ItemState) => state === "shared" || state === "learned" || state === "covered";
