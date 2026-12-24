import { scoreOf, type Comparison, type Score } from "@/lib/match/score";
import type { Change } from "@/lib/match/what-if";
import { comparisonOf, toChange } from "./analyse";
import { actions, type Session } from "./store";

/** One résumé against one job, with everything the visitor tries out, and the ways to change it. */
export interface Match {
  jobId: string;
  comparison: Comparison;
  change: Change;
  score: Score;
  /** Carries a skill into the lens or out of it. */
  set(id: string, inside: boolean): void;
  /** Another number of years, or undefined for the one we read. */
  setYears(years: number | undefined): void;
  /** Takes back everything the visitor moved by hand. */
  reset(): void;
}

export function matchOf(session: Session, jobId: string): Match | null {
  const text = session.jobs.find((job) => job.id === jobId)?.text ?? "";
  const comparison = comparisonOf(session.resume, text);
  if (!comparison) return null;
  const change = toChange(session.changes[jobId]);

  return {
    jobId,
    comparison,
    change,
    score: scoreOf(comparison, change),
    set(id, inside) {
      const item = comparison.items.find((one) => one.requirement.id === id);
      if (!item) return;
      const has = item.finding.status === "shown" || item.finding.status === "named";
      const learned = new Set(change.learned);
      const dropped = new Set(change.dropped);
      learned.delete(id);
      dropped.delete(id);
      if (inside && !has) learned.add(id);
      if (!inside && has) dropped.add(id);
      actions.setChange(jobId, { ...change, learned, dropped });
    },
    setYears(years) {
      actions.setChange(jobId, { learned: change.learned, dropped: change.dropped, ...(years === undefined ? {} : { years }) });
    },
    reset() {
      actions.setChange(jobId, { ...change, learned: new Set(), dropped: new Set() });
    },
  };
}
