import { sameCity, cityIn } from "@/lib/advert/identity";
import type { Advert, Condition } from "@/lib/advert/types";
import { LEVEL_NAMES, type DegreeLevel } from "@/lib/advert/education";
import { contentWords, joinWords, sameWord } from "@/lib/text/words";
import type { ResumeFacts } from "./facts";

export interface ConditionResult {
  condition: Condition;
  /** "ask" means: we cannot tell from the résumé, look at it yourself. */
  status: "met" | "missing" | "ask";
  note: string;
  scored: boolean;
}

function degreeResult(condition: Condition, facts: ResumeFacts): Omit<ConditionResult, "condition" | "scored"> {
  const [level, related, equivalent, ...fields] = condition.wanted;
  const needed = Number(level) as DegreeLevel;
  if (!facts.degree) return { status: "ask", note: "We could not find a degree in your résumé. If you have one, name it with the year." };
  if (facts.degree.level < needed) {
    return { status: equivalent ? "ask" : "missing", note: `Your résumé shows ${LEVEL_NAMES[facts.degree.level].toLowerCase()}.${equivalent ? " They also accept experience instead." : ""}` };
  }
  if (fields.length) {
    const mine = contentWords(facts.education);
    const same = fields.some((field) => contentWords(field).some((word) => mine.some((other) => sameWord(word, other))));
    if (!same) return { status: "ask", note: related ? "Your subject has another name. Say in one line how it is related." : `They name ${joinWords(fields, "or")}. Your subject is a different one.` };
  }
  return { status: "met", note: facts.degree.text };
}

function marksResult(condition: Condition, facts: ResumeFacts): Omit<ConditionResult, "condition" | "scored"> {
  const [percent, cgpa] = condition.wanted.map(Number);
  const mineCgpa = Number(facts.education.match(/(?:cgpa|gpa|sgpa)\D{0,4}(\d(?:\.\d+)?)|(\d(?:\.\d+)?)\s*\/\s*10\b/i)?.slice(1).find(Boolean));
  const minePercent = Number(facts.education.match(/(\d{2}(?:\.\d+)?)\s*%/)?.[1]);
  if (!percent && !cgpa) return { status: "ask", note: "Only you know this one." };
  // Most Indian universities turn a CGPA into a percentage by multiplying with 9.5.
  const mine = percent ? minePercent || mineCgpa * 9.5 : mineCgpa || minePercent / 9.5;
  const needed = percent || cgpa;
  if (!mine) return { status: "ask", note: "Your résumé does not show your marks." };
  const shown = minePercent ? `${minePercent}%` : `CGPA ${mineCgpa}`;
  return mine >= needed ? { status: "met", note: `Your résumé shows ${shown}.` } : { status: "missing", note: `Your résumé shows ${shown}.` };
}

function resultFor(condition: Condition, facts: ResumeFacts): Omit<ConditionResult, "condition" | "scored"> {
  switch (condition.kind) {
    case "degree":
      return degreeResult(condition, facts);
    case "marks":
      return marksResult(condition, facts);
    case "certificate": {
      const pattern = new RegExp(condition.wanted[0].replace(/\./g, "\\.?\\s?"), "i");
      return pattern.test(facts.text) ? { status: "met", note: "Your résumé names it." } : { status: "missing", note: "Your résumé does not name it. For some jobs this one is required by law, so ask before you apply." };
    }
    case "batch": {
      const year = facts.degree?.endYear;
      if (!year) return { status: "ask", note: "We could not find your passing year." };
      return condition.wanted.includes(String(year)) ? { status: "met", note: `You finish or finished in ${year}.` } : { status: "missing", note: `Your résumé says ${year}. Ask if they also take that year.` };
    }
    case "language": {
      const [language] = condition.wanted;
      if (facts.languages.includes(language)) return { status: "met", note: "You list it." };
      if (language === "English" && facts.wordCount > 40) return { status: "met", note: "Your résumé is written in English." };
      return facts.languages.length ? { status: "missing", note: `You list ${joinWords(facts.languages)}.` } : { status: "ask", note: "Your résumé does not say which languages you speak. Add a line." };
    }
    case "shift":
      return { status: "ask", note: "Decide if this works for you." };
    case "notice":
      return { status: "ask", note: "Say when you can start." };
    case "licence":
      return { status: "ask", note: "Say so in your résumé if you have it." };
    case "agreement":
      return { status: "ask", note: "Read the text before you sign." };
  }
}

const SCORED = new Set<Condition["kind"]>(["degree", "certificate", "batch", "marks", "language"]);

export function checkConditions(advert: Advert, facts: ResumeFacts): ConditionResult[] {
  return advert.conditions.map((condition) => ({ condition, ...resultFor(condition, facts), scored: SCORED.has(condition.kind) }));
}

/** Compares the places. This never changes the score, because only the visitor knows if they can move. */
export function placeNote(advert: Advert, facts: ResumeFacts): string | null {
  if (advert.workplace === "remote") return "You can do this job from home.";
  const theirs = cityIn(advert.location ?? "");
  if (!theirs) return null;
  if (!facts.city) return `The job is in ${theirs}. Your résumé does not say where you live.`;
  return sameCity(theirs, facts.city) ? `The job is in ${theirs}, where you are.` : `The job is in ${theirs}. Your résumé says ${facts.city}. If you would move, say so.`;
}
