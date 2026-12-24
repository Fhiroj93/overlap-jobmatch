import type { Advert } from "@/lib/advert/types";
import { findSkills } from "@/lib/resume/skills";
import { plural } from "@/lib/text/words";
import type { ResumeFacts } from "./facts";
import { titleCloseness } from "./roles";

export interface ExperienceResult {
  /** Years of work that is close to this job. Other work counts a quarter. Null when the résumé gives no dates. */
  years: number | null;
  /** All years, close or not. */
  total: number | null;
  /** Years that projects add, at most three months. */
  fromProjects: number;
  credit: number;
  /** More than they ask for, which some employers also worry about. */
  over: boolean;
  gapYears: number;
}

export const OTHER_WORK_COUNTS = 0.25;
const PROJECT_COUNTS = 1 / 12;
/** Two months short of a year is close enough. */
const TOLERANCE = 2 / 12;

function closeYears(advert: Advert, facts: ResumeFacts, sameTools: number): number {
  const wanted = new Set(advert.requirements.filter((item) => item.importance === "must").flatMap((item) => item.options));
  let close = 0;
  let other = 0;
  for (const job of facts.jobs) {
    const used = findSkills(`${job.title}\n${job.text}`).filter((skill) => wanted.has(skill.name)).length;
    const similar = titleCloseness(job.title, advert.title ?? "") >= 0.5;
    const counts = similar || used >= Math.max(2, Math.min(3, wanted.size / 3)) ? sameTools : 0;
    close += job.months * counts;
    other += job.months * (1 - counts);
  }
  const listed = (close + other) / 12;
  // Two jobs at the same time count once, so never go above the real total.
  const scale = facts.years !== null && listed > facts.years ? facts.years / listed : 1;
  return ((close + other * OTHER_WORK_COUNTS) / 12) * scale;
}

/** `sameTools` is below 1 when the job title names a tool the visitor does not have, for example a Java developer and a .NET job. */
export function readExperience(advert: Advert, facts: ResumeFacts, sameTools = 1): ExperienceResult {
  const total = facts.years;
  const years = total === null ? (facts.jobs.length ? null : 0) : facts.yearsFromText || !facts.jobs.length ? total : closeYears(advert, facts, sameTools);
  return scoreExperience(advert, years, total, facts.projects);
}

export function scoreExperience(advert: Advert, years: number | null, total: number | null, projects: number): ExperienceResult {
  const asked = advert.years;
  if (!asked) return { years, total, fromProjects: 0, credit: 1, over: false, gapYears: 0 };
  // Projects can stand in for a first year. Nobody becomes a senior through projects.
  const fromProjects = asked.min <= 3 ? Math.min(3, projects) * PROJECT_COUNTS : 0;
  if (years === null) return { years, total, fromProjects, credit: 0.5, over: false, gapYears: 0 };
  const have = years + fromProjects;
  const over = asked.max !== null && years > asked.max + (asked.min === 0 ? 2 : 3);
  const enough = asked.min === 0 || have + TOLERANCE >= asked.min;
  return {
    years,
    total,
    fromProjects,
    credit: over ? 0.85 : enough ? 1 : have / asked.min,
    over,
    gapYears: Math.max(0, asked.min - have),
  };
}

/** 1.33 becomes "1 year 4 months". */
export function sayYears(value: number): string {
  const months = Math.round(value * 12);
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (!months) return "no work yet";
  return [years ? plural(years, "year") : "", rest ? plural(rest, "month") : ""].filter(Boolean).join(" ");
}

export function sayAsked(advert: Advert): string {
  const { years } = advert;
  if (!years) return "";
  if (years.max !== null && years.max !== years.min) return years.min === 0 ? `up to ${plural(years.max, "year")}` : `${years.min} to ${plural(years.max, "year")}`;
  return years.min === 0 ? "no experience" : `${years.min < 1 ? sayYears(years.min) : plural(years.min, "year")} or more`;
}
