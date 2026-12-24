import { joinWords } from "@/lib/text/words";
import { degreeFields, degreeLevels, LEVEL_NAMES, type DegreeLevel } from "./education";
import { sentencesOf } from "./lines";
import type { AdvertLine, Condition, ConditionKind, Importance } from "./types";

export const LANGUAGES = "English|Hindi|Tamil|Telugu|Kannada|Malayalam|Marathi|Gujarati|Bengali|Punjabi|Odia|Urdu|Assamese|Arabic|French|German|Spanish|Japanese|Mandarin|Chinese|Korean|Portuguese|Italian|Dutch|Russian|Turkish|Polish".split("|");
const LANGUAGE = new RegExp(`\\b(${LANGUAGES.join("|")})\\b`, "g");
const LANGUAGE_CONTEXT = /\b(?:fluen(?:t|cy)|speak(?:ing|s)?|spoken|written|communicat|languages?|native|bilingual|read and write|command (?:of|over)|proficien|conversational|verbal)\b/i;

const CERTIFICATES: [string, RegExp][] = [
  ["B.Ed", /\bB\.?\s?Ed\b/],
  ["D.El.Ed", /\bD\.?\s?El\.?\s?Ed\b/i],
  ["CA (Chartered Accountant)", /\b(?:qualified CA|CA qualified|CA (?:inter|final|pursuing)|semi[- ]qualified CA|chartered accountant (?:qualification|required))\b/i],
  ["CFA", /\bCFA\b/],
  ["LLB", /\bLL\.?B\b/],
  ["MBBS", /\bMBBS\b/],
];

const NICE = /\b(?:preferred|preferably|a plus|advantage|desirable|nice to have|good to have|bonus|ideally)\b/i;

export function batchYears(text: string): number[] {
  const context = text.match(/((?:20\d{2}[\s,/&–-]*(?:or|and|to)?[\s,/&–-]*)+)\s*(?:batch(?:es)?|pass[\s-]?outs?|passing|graduates?|grads?)|(?:batch(?:es)?|passing year|year of passing|pass[\s-]?outs?|graduating in)\s*(?:of|:|-|in)?\s*((?:20\d{2}[\s,/&–-]*(?:or|and|to)?[\s,/&–-]*)+)/i);
  const years = [...((context?.[1] ?? context?.[2] ?? "").matchAll(/20\d{2}/g))].map((match) => Number(match[0]));
  if (years.length === 2 && /–|-|to/.test(context?.[0] ?? "") && years[1] - years[0] > 1 && years[1] - years[0] < 6) {
    return Array.from({ length: years[1] - years[0] + 1 }, (_, index) => years[0] + index);
  }
  return [...new Set(years)];
}

/** Things that are not skills but can decide an application: degrees, languages, passing year, shifts. */
export function readConditions(lines: AdvertLine[]): Condition[] {
  const found = new Map<string, Condition>();
  const add = (kind: ConditionKind, label: string, line: AdvertLine, wanted: string[], importance: Importance) => {
    const key = kind === "language" || kind === "certificate" ? `${kind}:${label}` : kind;
    if (!found.has(key)) found.set(key, { kind, label, line: line.text, wanted, importance });
  };

  for (const line of lines) {
    if (line.section === "about" || line.section === "legal" || line.section === "benefits") continue;
    for (const sentence of sentencesOf(line.text)) {
      const importance: Importance = line.section === "nice" || NICE.test(sentence) ? "nice" : "must";
      const levels = degreeLevels(sentence);
      const aboutStudents = /\b(?:students?|teach|classes|grade)\b/i.test(sentence) && !/\bqualif|\beligib|\bwith b\.?ed|\bdegree|\bgraduate/i.test(sentence);
      if (levels.length && !aboutStudents) {
        const lowest = Math.min(...levels) as DegreeLevel;
        const { fields, related } = degreeFields(sentence);
        const subject = fields.length ? ` in ${joinWords(related ? [...fields, "a related field"] : fields, "or")}` : "";
        const equivalent = /\bor (?:equivalent|similar|relevant) (?:work |practical )?experience|or equivalent\b/i.test(sentence);
        // Short lines such as "GNM / B.Sc Nursing" say it best themselves.
        const own = sentence.length <= 64 && !/^(?:minimum|must|should|you|a|the)\b/i.test(sentence) ? sentence.replace(/[.\s]+$/, "") : "";
        add("degree", own || `${LEVEL_NAMES[lowest]}${subject}${equivalent ? ", or experience instead" : ""}`, line, [String(lowest), related ? "related" : "", equivalent ? "equivalent" : "", ...fields], importance);
      }
      for (const [label, pattern] of CERTIFICATES) if (pattern.test(sentence)) add("certificate", label, line, [label.split(" ")[0]], importance);

      const years = batchYears(sentence);
      if (years.length) add("batch", `Passing year ${joinWords(years.map(String), "or")}`, line, years.map(String), importance);
      const marks = sentence.match(/(?:minimum|min\.?|at least|above|with)?\s*(\d{2})\s*%\s*(?:and above|or above|or more|\+)?(?=[^.]{0,40}(?:throughout|academ|aggregate|marks|in (?:10|x|12|grad)))|(?:cgpa|gpa)\s*(?:of|:|above|>=?|minimum)?\s*(\d(?:\.\d+)?)/i);
      if (marks) add("marks", marks[1] ? `At least ${marks[1]}%` : `CGPA of ${marks[2]} or more`, line, [marks[1] ?? "", marks[2] ?? ""], importance);
      if (/\bno (?:active |standing |current )?(?:backlogs?|arrears)\b/i.test(sentence) && !marks) add("marks", "No open backlogs", line, ["", ""], importance);

      if (LANGUAGE_CONTEXT.test(sentence)) for (const match of sentence.matchAll(LANGUAGE)) add("language", match[1], line, [match[1]], importance);
      if (/\b(?:rotational|night|evening|weekend|24\s?[x/*]\s?7|us|uk) shifts?\b|\bshifts?\s*[:–-]|\brotational\b|\bon[- ]call\b/i.test(sentence)) add("shift", /night/i.test(sentence) ? "Night shifts" : /on[- ]call/i.test(sentence) ? "On call at times" : "Shift work", line, [], importance);
      if (/\b(?:immediate(?:ly)? (?:joiners?|joining|available)|notice period)\b/i.test(sentence)) add("notice", /immediate/i.test(sentence) ? "Can start very soon" : "A limit on your notice period", line, [], importance);
      if (/\b(?:driving licen[cs]e|two[- ]?wheeler|own (?:bike|vehicle|car))\b/i.test(sentence)) add("licence", /two[- ]?wheeler|bike/i.test(sentence) ? "A two-wheeler" : "A driving licence", line, [], importance);
      if (/\b(?:relocat(?:e|ion|ing)|willing(?:ness)? to travel|extensive travel)\b/i.test(sentence) && !found.has("shift")) add("shift", /travel/i.test(sentence) ? "Travel for work" : "Ready to move", line, [], importance);
    }
  }
  return [...found.values()].slice(0, 12);
}
