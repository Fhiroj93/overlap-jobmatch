import { joinWords } from "@/lib/text/words";
import { OTHER_WORK_COUNTS, sayAsked, sayYears, scoreExperience } from "./experience";
import { scoreOf, type Comparison } from "./score";
import { afterChange, isIn, NO_CHANGE, type Change } from "./what-if";

export type VerdictId = "strong" | "worth" | "stretch" | "not-yet" | "check" | "unknown";

export interface Verdict {
  id: VerdictId;
  title: string;
  text: string;
}

export const VERDICT_LIMITS = { strong: 75, worth: 55, stretch: 35 } as const;

export interface MustCount {
  met: number;
  /** Something related is there. */
  close: number;
  total: number;
}

export function countMust(comparison: Comparison, change: Change = NO_CHANGE): MustCount {
  const must = comparison.items.filter((item) => item.requirement.importance === "must");
  const after = afterChange(comparison.items, change);
  const states = must.map((item) => after.get(item.requirement.id)?.state ?? "missing");
  return { met: states.filter(isIn).length, close: states.filter((state) => state === "close").length, total: must.length };
}

function mustSentence({ met, close, total }: MustCount): string {
  if (!total) return "The advert names no must-have skills.";
  if (met === total) return total === 1 ? "You have the one skill they must have." : `You meet all ${total} must-haves.`;
  const near = close ? ` and come close to ${met ? `${close} more` : close}` : "";
  if (!met) return total === 1 ? (close ? "You come close to the one skill they must have." : "You do not show the one skill they must have.") : `You show none of the ${total} must-haves${near}.`;
  return `You meet ${met} of ${total} must-haves${near}.`;
}

/** "You have 6 months. They ask for 1 to 2 years." */
export function experienceSentence(comparison: Comparison, change: Change = NO_CHANGE): string {
  const { advert, experience } = comparison;
  const years = change.years ?? experience.years;
  if (!advert.years) return "The advert does not say how many years they want.";
  const asked = sayAsked(advert);
  if (years === null) return `They ask for ${asked}. Your résumé has no dates that we can read.`;
  if (!years) return advert.years.min === 0 ? `They ask for ${asked}, so you can start here.` : `They ask for ${asked}. Your résumé shows no paid work yet.`;
  const { total } = experience;
  if (total === null || change.years !== undefined || total - years <= 0.5) return `You have ${sayYears(years)}. They ask for ${asked}.`;
  // `years` holds a quarter of the other work. Take it out again, so the sentence only names what is really close.
  const close = Math.max(0, (years - total * OTHER_WORK_COUNTS) / (1 - OTHER_WORK_COUNTS));
  if (close < 1 / 12) return `You have ${sayYears(total)} of work, but none of it is close to this job. They ask for ${asked}.`;
  return `You have ${sayYears(close)} close to this job, out of ${sayYears(total)} in total. They ask for ${asked}.`;
}

export function verdictId(total: number): Exclude<VerdictId, "check" | "unknown"> {
  if (total >= VERDICT_LIMITS.strong) return "strong";
  if (total >= VERDICT_LIMITS.worth) return "worth";
  return total >= VERDICT_LIMITS.stretch ? "stretch" : "not-yet";
}

const TITLES: Record<VerdictId, string> = {
  strong: "Strong match: apply",
  worth: "Worth applying",
  stretch: "A stretch",
  "not-yet": "Not yet",
  check: "Check this advert first",
  unknown: "Too little to compare",
};

const ADVICE: Record<Exclude<VerdictId, "check" | "unknown">, string> = {
  strong: "Send it this week, and put your proof lines near the top.",
  worth: "Many people get jobs without meeting every line. Close one gap and say so in your letter.",
  stretch: "People do get jobs like this, but not often. Apply if you can show one project that comes very close.",
  "not-yet": "Use this advert as a map. Learn what it asks for, and apply for a smaller step now.",
};

/** What the number means, in words. */
export function verdictOf(comparison: Comparison, change: Change = NO_CHANGE): Verdict {
  const score = scoreOf(comparison, change);
  const serious = comparison.advert.checks.filter((check) => check.weight === 3);
  if (serious.length) return { id: "check", title: TITLES.check, text: `${serious[0].title}. ${serious.length > 1 ? `There ${serious.length === 2 ? "is one more point" : `are ${serious.length - 1} more points`} like this. ` : ""}Read why before you send anything.` };
  if (!score.known) return { id: "unknown", title: TITLES.unknown, text: "This advert says almost nothing about what they need. Ask for the full job description." };
  const id = verdictId(score.total);
  return { id, title: TITLES[id], text: `${mustSentence(countMust(comparison, change))} ${experienceSentence(comparison, change)}` };
}

export function adviceFor(id: VerdictId): string {
  return id === "check" || id === "unknown" ? "" : ADVICE[id];
}

export interface GapAdvice {
  title: string;
  text: string;
  /** Job titles to search for instead. */
  search: string[];
}

const RANK = /\b(?:senior|sr\.?|lead|principal|staff|head of|chief|junior|jr\.?|associate|trainee|intern(?:ship)?|(?:i{1,3}|iv|v)$)\b\s*/gi;

/** The same job one step lower: "Senior Backend Engineer (Java)" gives "Junior Backend Engineer". */
export function easierTitles(title: string | undefined, years: number): string[] {
  const core = (title ?? "").replace(/\(.*?\)/g, " ").split(/\s[-–—|]\s|,/)[0].replace(RANK, " ").replace(/\bManager\b/, "Executive").replace(/\s+/g, " ").trim();
  if (core.length < 4 || core.split(" ").length > 5) return [];
  return years >= 1 ? [`Junior ${core}`, `Associate ${core}`] : [`Junior ${core}`, `Trainee ${core}`, `${core} Intern`];
}

/** The experience gap in plain words, and what can stand in for it. */
export function gapAdvice(comparison: Comparison, change: Change = NO_CHANGE): GapAdvice | null {
  const { advert, facts } = comparison;
  if (!advert.years) return null;
  const experience = change.years === undefined ? comparison.experience : scoreExperience(advert, change.years, facts.years, facts.projects);
  const have = experience.years ?? 0;
  const search = easierTitles(advert.title, have);
  if (experience.over) return { title: "You have more than they ask for", text: "Some employers worry that you will leave soon. Say in one line why you want this job.", search: [] };
  if (experience.years === null) return { title: "Your dates are missing", text: "Write the month and year next to every job, for example “Jan 2025 to Jun 2025”. Many employers search by years.", search: [] };
  const gap = experience.gapYears;
  if (gap <= 2 / 12 || advert.years.min === 0) {
    return have > 0
      ? { title: "Enough experience", text: "Put the job that is closest to this one first, even if it is an internship.", search: [] }
      : { title: "No experience needed", text: "Show your projects first. Write what you built, who used it and what you did yourself.", search: [] };
  }
  const short = `You are ${sayYears(gap)} short`;
  if (gap >= 3.5) return { title: short, text: "They want someone who has done this for years, and a course cannot replace that. Look for the same job one step lower, and keep this advert as a list of what to learn.", search };
  if (have < 1) {
    return {
      title: short,
      text: "Internships, freelance work and a project that real people use can stand in for a first year. Write how many people used it and what changed.",
      search: gap > 1.25 ? search : [],
    };
  }
  if (gap <= 1.25) return { title: short, text: "Close enough to apply. Start your letter with the work that is closest to this job.", search: [] };
  return { title: short, text: "Smaller companies are often more flexible than the advert. If you apply, start your letter with the work that comes closest. Also look for the same job one step lower.", search };
}

/** One spoken sentence for screen readers and for the share text. */
export function summaryOf(comparison: Comparison, change: Change = NO_CHANGE): string {
  const score = scoreOf(comparison, change);
  const verdict = verdictOf(comparison, change);
  const parts = score.parts.map((part) => `${part.points} of ${part.max}`);
  return score.known ? `${score.total} out of 100. ${verdict.title}. Points by part: ${joinWords(parts)}.` : `${verdict.title}. ${verdict.text}`;
}

