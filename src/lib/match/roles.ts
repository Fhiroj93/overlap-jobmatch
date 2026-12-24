import { NEAR_FAMILIES, ROLE_FAMILIES, STUDY_FAMILIES, type RoleFamily } from "@/data/role-families";
import { contentWords, sameWord } from "@/lib/text/words";

export function familyOf(title: string): RoleFamily | null {
  for (const [family, pattern] of Object.entries(ROLE_FAMILIES) as [RoleFamily, RegExp][]) {
    if (pattern.test(title)) return family;
  }
  return null;
}

function closeness(a: RoleFamily, b: RoleFamily): number {
  if (a === b) return 1;
  return NEAR_FAMILIES.find(([x, y]) => (x === a && y === b) || (x === b && y === a))?.[2] ?? 0;
}

const RANK_WORDS = /\b(?:senior|sr|junior|jr|lead|head|chief|principal|staff|associate|assistant|trainee|intern(?:ship)?|fresher|entry|level|i{1,3}|iv|manager|executive|officer|engineer|developer|specialist)\b/gi;

/** How close two job titles are, from 0 to 1, whatever their rank. */
export function titleCloseness(mine: string, theirs: string): number {
  const [a, b] = [familyOf(mine), familyOf(theirs)];
  if (a && b) return closeness(a, b);
  // Titles we have no group for: compare the words that say what the job is about.
  const left = contentWords(mine.replace(RANK_WORDS, " "));
  const right = contentWords(theirs.replace(RANK_WORDS, " "));
  if (!left.length || !right.length) return 0;
  const shared = right.filter((word) => left.some((other) => sameWord(word, other))).length;
  return shared / right.length;
}

/** How well a course of study prepares for a title. */
export function studyCloseness(education: string, title: string): number {
  const family = familyOf(title);
  if (!family) return 0;
  return STUDY_FAMILIES.reduce((best, [pattern, families]) => (pattern.test(education) ? Math.max(best, families[family] ?? 0) : best), 0);
}
