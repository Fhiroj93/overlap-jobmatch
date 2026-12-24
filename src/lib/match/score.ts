import type { Advert } from "@/lib/advert/types";
import { checkConditions, placeNote, type ConditionResult } from "./conditions";
import { findEvidence } from "./evidence";
import { readExperience, scoreExperience, type ExperienceResult } from "./experience";
import type { ResumeFacts } from "./facts";
import { isTechnology, skillNamed } from "@/lib/resume/skills";
import { studyCloseness, titleCloseness } from "./roles";
import { afterChange, NO_CHANGE, type Change, type Item, type ItemAfter } from "./what-if";

/** What each part can give. When an advert does not mention a part, its points go to the others. */
export const PART_POINTS = { must: 55, experience: 20, nice: 10, role: 10, conditions: 5 } as const;
export type PartId = keyof typeof PART_POINTS;
export const PART_NAMES: Record<PartId, string> = {
  must: "Must-have skills",
  experience: "Experience",
  nice: "Nice-to-haves",
  role: "Similar work",
  conditions: "Education and conditions",
};

export interface RoleResult {
  credit: number;
  /** The title or course that is closest to the job. */
  from?: string;
  basis: "work" | "study" | "skills" | "none";
}

/** Everything that does not change while the visitor plays "what if". */
export interface Comparison {
  facts: ResumeFacts;
  advert: Advert;
  items: Item[];
  experience: ExperienceResult;
  role: RoleResult;
  conditions: ConditionResult[];
  place: string | null;
  /** Skills in the résumé that the advert does not ask for. */
  extras: string[];
}

export interface Part {
  id: PartId;
  /** Whole points. The points of all parts add up to `sum`. */
  points: number;
  max: number;
  share: number;
}

export interface Score {
  /** The number in the middle, 0 to 100. */
  total: number;
  /** The same number before rounding, used to draw the discs. */
  exact: number;
  parts: Part[];
  sum: number;
  /** Points taken off because the advert asks for many more years. */
  heldBack: number;
  /** False when the advert says nothing we can compare. */
  known: boolean;
}

/** A ".NET Developer" job and a Java developer: the same kind of work, but not the same tools. Then the past counts less. */
function sameTools(items: Item[]): number {
  const credits = items
    .filter(({ requirement }) => requirement.inTitle && requirement.options.some((name) => { const skill = skillNamed(name); return skill !== undefined && isTechnology(skill); }))
    .map((item) => item.finding.credit);
  return credits.length ? 0.5 + 0.5 * Math.max(...credits) : 1;
}

function readRole(advert: Advert, facts: ResumeFacts, items: Item[]): RoleResult {
  const title = advert.title ?? "";
  const tools = sameTools(items);
  const work = facts.titles.map((mine) => ({ from: mine, credit: titleCloseness(mine, title) * tools })).sort((a, b) => b.credit - a.credit)[0];
  const study = facts.degree ? { from: facts.degree.text, credit: studyCloseness(facts.education.slice(0, 600), title) } : undefined;
  const must = items.filter((item) => item.requirement.importance === "must");
  const shown = must.length ? must.filter((item) => item.finding.status === "shown").length / must.length : 0;
  const projects = facts.projects > 0 && must.length >= 2 ? { credit: Math.min(0.7, shown) } : undefined;

  const options: RoleResult[] = [
    ...(work ? [{ credit: work.credit, from: work.from, basis: "work" as const }] : []),
    ...(study ? [{ credit: study.credit, from: study.from, basis: "study" as const }] : []),
    ...(projects ? [{ credit: projects.credit, basis: "skills" as const }] : []),
  ];
  const top = options.reduce<RoleResult>((best, item) => (item.credit > best.credit ? item : best), { credit: 0, basis: "none" });
  return top;
}

export function compare(facts: ResumeFacts, advert: Advert): Comparison {
  const items = advert.requirements.map((requirement) => ({ requirement, finding: findEvidence(requirement, facts) }));
  const asked = new Set(advert.requirements.flatMap((requirement) => requirement.options));
  const standIns = new Set(items.map((item) => item.finding.via?.skill.toLowerCase()));
  return {
    facts,
    advert,
    items,
    experience: readExperience(advert, facts, sameTools(items)),
    role: readRole(advert, facts, items),
    conditions: checkConditions(advert, facts),
    place: placeNote(advert, facts),
    extras: facts.skills.filter((skill) => !asked.has(skill.name) && !skill.written.some((word) => standIns.has(word.toLowerCase()))).map((skill) => skill.name),
  };
}

function weighted(items: Item[], after: Map<string, ItemAfter>): number | null {
  const weight = items.reduce((sum, item) => sum + item.requirement.weight, 0);
  return weight ? items.reduce((sum, item) => sum + item.requirement.weight * (after.get(item.requirement.id)?.credit ?? 0), 0) / weight : null;
}

/**
 * Someone with no experience can match many words in an advert for a senior. The number would then say "apply" where an
 * honest adviser would say "not yet". Points above the limit count only a fifth, and the page shows how many were held back.
 */
function limitFor(advert: Advert, experience: ExperienceResult): number {
  const asked = advert.years?.min ?? 0;
  if (!asked || experience.years === null) return 100;
  const share = (experience.years + experience.fromProjects) / asked;
  if (experience.gapYears >= 3.5 && share < 0.35) return 30;
  if (experience.gapYears >= 1.75 && share < 0.5) return 45;
  return 100;
}

/** Rounds a list so that it adds up to the target. The largest remainders go up first, and nothing passes its limit. */
function roundTo(target: number, exact: number[], limits: number[]): number[] {
  const whole = exact.map((value, index) => Math.min(Math.floor(value + 1e-9), limits[index]));
  const order = exact.map((value, index) => ({ index, rest: value - Math.floor(value + 1e-9) })).sort((a, b) => b.rest - a.rest);
  let open = target - whole.reduce((sum, value) => sum + value, 0);
  for (let round = 0; open > 0 && round < exact.length * 2; round++) {
    const { index } = order[round % order.length];
    if (whole[index] >= limits[index]) continue;
    whole[index]++;
    open--;
  }
  return whole;
}

/** People check sums. The parts, as shown, always add up to the total, as shown. */
function roundParts(parts: { id: PartId; max: number; share: number }[]): Part[] {
  if (!parts.length) return [];
  const max = roundTo(100, parts.map((part) => part.max), parts.map(() => 100));
  const exact = parts.map((part) => part.max * part.share);
  const points = roundTo(Math.round(exact.reduce((sum, value) => sum + value, 0)), exact, max);
  return parts.map((part, index) => ({ id: part.id, share: part.share, max: max[index], points: points[index] }));
}

export function scoreOf(comparison: Comparison, change: Change = NO_CHANGE): Score {
  const { advert, items, conditions, role, facts } = comparison;
  const experience = change.years === undefined ? comparison.experience : scoreExperience(advert, change.years, facts.years, facts.projects);
  const after = afterChange(items, change);
  const scored = conditions.filter((item) => item.scored);
  const conditionWeight = (item: ConditionResult) => (item.condition.importance === "nice" ? 0.5 : 1);

  const shares: Record<PartId, number | null> = {
    must: weighted(items.filter((item) => item.requirement.importance === "must"), after),
    experience: advert.years ? experience.credit : null,
    nice: weighted(items.filter((item) => item.requirement.importance === "nice"), after),
    role: advert.title ? role.credit : null,
    conditions: scored.length
      ? scored.reduce((sum, item) => sum + conditionWeight(item) * (item.status === "met" ? 1 : item.status === "ask" ? 0.5 : 0), 0) / scored.reduce((sum, item) => sum + conditionWeight(item), 0)
      : null,
  };

  const active = (Object.keys(PART_POINTS) as PartId[]).filter((id) => shares[id] !== null);
  const known = active.some((id) => id !== "role") && items.length > 0;
  const available = active.reduce((sum, id) => sum + PART_POINTS[id], 0) || 1;
  const parts = roundParts(active.map((id) => ({ id, max: (PART_POINTS[id] * 100) / available, share: shares[id] as number })));
  const sumExact = active.reduce((sum, id) => sum + ((PART_POINTS[id] * 100) / available) * (shares[id] as number), 0);
  const limit = limitFor(advert, experience);
  const exact = sumExact > limit ? limit + (sumExact - limit) * 0.2 : sumExact;
  const sum = parts.reduce((total, part) => total + part.points, 0);
  const total = Math.round(exact);
  return { total, exact, parts, sum, heldBack: sum - total, known };
}

/** How many points learning this one skill would add right now. */
export function gainOf(comparison: Comparison, item: Item, change: Change = NO_CHANGE): number {
  const learned = new Set(change.learned);
  const dropped = new Set(change.dropped);
  learned.delete(item.requirement.id);
  const before = scoreOf(comparison, { ...change, learned, dropped }).exact;
  learned.add(item.requirement.id);
  dropped.delete(item.requirement.id);
  return Math.max(0, scoreOf(comparison, { ...change, learned, dropped }).exact - before);
}
