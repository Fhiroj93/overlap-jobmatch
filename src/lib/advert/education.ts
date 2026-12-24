/** Reading degrees, for adverts and résumés alike. */

/** 1 school year 10, 2 school year 12, 3 diploma, 4 bachelor, 5 master, 6 doctorate. */
export type DegreeLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Abbreviations are matched with their capitals, so that "you will be in Pune" is not a B.E. degree. */
const LEVELS: [DegreeLevel, RegExp, RegExp][] = [
  [6, /\bPh\.?\s?D\b/, /\b(?:doctorate|doctoral)\b/i],
  [5, /\b(?:M\.?\s?Tech|M\.\s?E|MCA|MBA|PGDM|M\.?\s?Sc|M\.?\s?Com|M\.\s?A|MA(?=\s*\/|\s+in\b)|M\.?\s?Ed|M\.?\s?Pharm|LL\.?M|MS(?= in))\b/, /\b(?:master(?:['’]?s)?(?: degree)?|post[- ]?graduat(?:e|ion))\b/i],
  [
    4,
    /\b(?:B\.?\s?Tech|B\.\s?E|BE|BCA|BBA|BMS|B\.?\s?Sc|B\.?\s?Com|B\.\s?A|BA|B\.?\s?Arch|B\.?\s?Des|B\.?\s?Pharm|LL\.?B|MBBS|BDS)\b/,
    /\b(?:bachelor(?:['’]?s)?(?: degree)?|(?<!post[- ]?|under[- ]?)graduat(?:e|ion)|undergraduate degree|any degree|(?:college|university|engineering|relevant) degree|degree (?:in|holder)|abgeschlossenes studium)\b/i,
  ],
  [3, /\b(?:ITI|GNM)\b/, /\b(?:diploma|polytechnic)\b/i],
  [2, /\b(?:XII|HSC)\b/, /\b(?:12th|higher secondary|intermediate pass|plus two|10\s?\+\s?2)\b/i],
  [1, /\b(?:SSC|SSLC)\b/, /\b(?:10th|matric(?:ulation)?)\b/i],
];

export const LEVEL_NAMES: Record<DegreeLevel, string> = {
  1: "Class 10",
  2: "Class 12",
  3: "Diploma",
  4: "Bachelor's degree",
  5: "Master's degree",
  6: "Doctorate",
};

export function degreeLevels(text: string): DegreeLevel[] {
  return LEVELS.filter(([, short, words]) => short.test(text) || words.test(text)).map(([level]) => level);
}

/** The same text without the degree and its subject, so "B.Sc Nursing" or "degree in Statistics" is not read as a skill. */
export function withoutDegree(text: string): string {
  if (!degreeLevels(text).length) return text;
  return text.replace(/(?:\b(?:B|M)\.?\s?(?:Tech|Sc|Com|Ed|Pharm|Arch|Des)\b|\b(?:B|M)\.\s?[AE]\b|\b(?:BE|BA|MA|MCA|BCA|MBA|BBA|GNM|PGDM)\b|\b(?:bachelor|master)(?:['’]?s)?\b|\b(?:post[- ]?)?graduat(?:e|ion)\b|\bdegree\b|\bdiploma\b)[^;.]*?(?=\bwith\b|[;]|\.(?:\s|$)|$)/i, " ");
}

/** The subjects named after "in": "Bachelor's degree in Statistics, Mathematics or a related field". */
export function degreeFields(text: string): { fields: string[]; related: boolean } {
  const match = text.match(/\b(?:degree|bachelor(?:['’]?s)?|master(?:['’]?s)?|graduat(?:e|ion)|tech|b\.?e\.?|b\.?sc\.?|b\.?com\.?|diploma|studium)\b[^.;]{0,24}?\s(?:in|der)\s+([^.;(]{3,90})/i);
  if (!match) return { fields: [], related: false };
  const fields = match[1]
    .split(/\s*,\s*|\s+or\s+|\s+and\s+|\s*\/\s*|\s+oder\s+/i)
    .map((part) => part.replace(/^(?:a|an|any|the)\s+/i, "").replace(/\s+(?:with|preferred|required|from|is|eine).*$/i, "").trim())
    .filter((part) => /^[A-Za-z& -]{3,40}$/.test(part));
  const related = fields.some((field) => /related|relevant|similar|equivalent|quantitative|vergleichbar/i.test(field));
  return { fields: fields.filter((field) => !/related|relevant|similar|equivalent|vergleichbar|^field$|discipline/i.test(field)).slice(0, 5), related };
}
