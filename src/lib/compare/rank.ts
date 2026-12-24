import { gainOf, scoreOf, type Comparison } from "@/lib/match/score";
import { afterChange, isIn, NO_CHANGE, type Change } from "@/lib/match/what-if";
import { verdictOf } from "@/lib/match/wording";

export interface JobToCompare {
  id: string;
  comparison: Comparison;
}

export interface RankedJob {
  id: string;
  title: string;
  company: string;
  total: number;
  /** The exact share for drawing the lens, 0 to 1. */
  fraction: number;
  verdict: string;
  /** The skills that would help most, best first. */
  gaps: string[];
  /** The advert has a point that must be checked first. It keeps its number, but we never recommend it. */
  serious: boolean;
}

/** "in": you have it. "close": something related. "missing": you do not. */
export type CellState = "in" | "close" | "missing";

export interface SkillRow {
  name: string;
  cells: Record<string, { state: CellState; must: boolean } | undefined>;
  /** How many of the jobs ask for it. */
  asked: number;
  /** At least one of the jobs asks for it and you do not have it yet. */
  open: boolean;
}

/** A skill learned once counts in every job that asks for it. */
function changeFor(comparison: Comparison, learned: ReadonlySet<string>): Change {
  if (!learned.size) return NO_CHANGE;
  const ids = comparison.items.filter((item) => item.requirement.options.some((name) => learned.has(name))).map((item) => item.requirement.id);
  return { ...NO_CHANGE, learned: new Set(ids) };
}

/** Best match first. Jobs that need a check first come after the others, whatever their number is. */
export function rankJobs(jobs: readonly JobToCompare[], learned: ReadonlySet<string> = new Set()): RankedJob[] {
  return jobs
    .map(({ id, comparison }): RankedJob => {
      const change = changeFor(comparison, learned);
      const score = scoreOf(comparison, change);
      const after = afterChange(comparison.items, change);
      const gaps = comparison.items
        .filter((item) => !isIn(after.get(item.requirement.id)?.state ?? "missing"))
        .sort((a, b) => gainOf(comparison, b, change) - gainOf(comparison, a, change))
        .map((item) => item.requirement.label);
      return {
        id,
        title: comparison.advert.title ?? "Job without a title",
        company: comparison.advert.company ?? "No company named",
        total: score.total,
        fraction: score.exact / 100,
        verdict: verdictOf(comparison, change).title,
        gaps,
        serious: comparison.advert.checks.some((check) => check.weight === 3),
      };
    })
    .sort((a, b) => Number(a.serious) - Number(b.serious) || b.fraction - a.fraction);
}

/** One row per skill and one column per job. Skills that most jobs ask for and you do not have come first. */
export function skillRows(jobs: readonly JobToCompare[], learned: ReadonlySet<string> = new Set()): SkillRow[] {
  const alone = new Set(jobs.flatMap(({ comparison }) => comparison.items.filter((item) => item.requirement.options.length === 1).map((item) => item.requirement.options[0])));
  const rows = new Map<string, SkillRow>();
  for (const { id, comparison } of jobs) {
    // The order of the rows must not change when a switch is pressed, so "open" looks at the résumé and not at the switches.
    const after = afterChange(comparison.items, changeFor(comparison, learned));
    for (const { requirement, finding } of comparison.items) {
      // "React or Angular" goes into the React row when another job asks for React.
      const name = requirement.options.find((option) => alone.has(option)) ?? finding.option ?? requirement.options[0];
      const state = after.get(requirement.id)?.state ?? "missing";
      const row = rows.get(name) ?? { name, cells: {}, asked: 0, open: false };
      row.cells[id] = { state: isIn(state) ? "in" : state === "close" ? "close" : "missing", must: requirement.importance === "must" };
      row.open ||= finding.status === "missing" || finding.status === "close";
      rows.set(name, row);
    }
  }
  const list = [...rows.values()].map((row) => ({ ...row, asked: Object.keys(row.cells).length }));
  return list.sort((a, b) => b.asked - a.asked || Number(b.open) - Number(a.open));
}
