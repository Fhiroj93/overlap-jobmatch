import { findSkills, isHardSkill, onlyInContext } from "@/lib/resume/skills";
import { checkAdvert } from "./checks";
import { readConditions } from "./conditions";
import { findCompany, findPay, findPlace, findSeniority, findTitle } from "./identity";
import { detectOtherLanguage } from "./language";
import { toLines } from "./lines";
import { removeNoise } from "./noise";
import { readRequirements } from "./requirements";
import { assignSections } from "./sections";
import type { Advert } from "./types";
import { readYears } from "./years";

const wordCount = (text: string) => text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;

/** Turns pasted text into a structured advert. Runs in the browser and never fails: a strange text gives an empty advert. */
export function readAdvert(input: string): Advert {
  const { kept, ignored } = removeNoise(toLines(input));
  const lines = assignSections(kept);
  const text = kept.map((line) => line.text).join("\n");
  const allSkills = onlyInContext(findSkills(text), findSkills(text));

  const title = findTitle(lines);
  const years = readYears(lines, title);
  const entryLevel = years?.min === 0 || /\b(?:freshers?|interns?|internship|trainee|walk[- ]?in)\b/i.test(title ?? "");
  const requirements = readRequirements(lines, title, allSkills, entryLevel);
  const conditions = readConditions(lines);
  const words = wordCount(text);
  const found = requirements.length + conditions.length + (years ? 1 : 0);

  const advert: Omit<Advert, "checks"> = {
    title,
    company: findCompany(lines, title, input.slice(0, 40_000)),
    ...findPlace(lines),
    seniority: findSeniority(title, years, text),
    years,
    pay: findPay(lines),
    requirements,
    softSkills: allSkills.filter((skill) => !isHardSkill(skill)).map((skill) => skill.name),
    conditions,
    lines,
    ignored,
    otherLanguage: detectOtherLanguage(text),
    detail: found === 0 ? "empty" : words < 45 || requirements.length < 2 ? "thin" : "good",
    wordCount: words,
    text,
  };
  return { ...advert, checks: checkAdvert(advert) };
}
