import { sentencesOf } from "./lines";
import type { AdvertLine, YearsAsked } from "./types";

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen"];
const NUMBER = `(?:\\d{1,2}(?:\\.\\d)?|${NUMBER_WORDS.join("|")})`;
const UNIT = "(?:years?|yrs?\\.?|yr|months?|jahren?|ans|años|anos|anni|jaar)";

const RANGE = new RegExp(`\\b(${NUMBER})\\s*(${UNIT})?\\s*(?:-|–|—|to)\\s*(${NUMBER})\\s*\\+?\\s*(${UNIT})(?!\\s*old)`, "i");
const UP_TO = new RegExp(`\\b(?:up ?to|less than|maximum(?: of)?|max\\.?|under|not more than|within)\\s*(${NUMBER})\\s*(${UNIT})`, "i");
const SINGLE = new RegExp(`\\b(${NUMBER})\\s*(?:\\(\\w+\\)\\s*)?(?:\\+|plus|or more)?\\s*(${UNIT})(?!\\s*old)`, "i");
const LABELLED_BARE = new RegExp(`^(?:${NUMBER})\\s*(?:-|–|to)\\s*(?:${NUMBER})$`, "i");

const ABOUT_WORK = /\bexperience|\bexp\b|\bexperienced\b|worked|working as|background in|hands-on|in (?:a|the) (?:similar|same|related) (?:role|field)|track record|erfahrung|expérience|experiencia|experiência|esperienza|ervaring/i;
/** Years that say something else: the age of the company, a contract, a course, a person's age. */
const OTHER_MEANING =
  /\b(?:years? (?:old|of age|of (?:excellence|legacy|history|trust|service to|serving|heritage|innovation))|in business|founded|established|since (?:19|20)\d\d|celebrating|for (?:over|more than|nearly|almost|the last|the past)|bond|agreement|contract|commitment|warranty|tenure|degree|diploma|programme?|course|cours?e|age(?:d)?\b|valid|served|serving|has been|have been|we are|we have|our (?:company|team|firm)|leading (?:provider|company))/i;

const FRESHERS = /\b(?:freshers?(?: (?:can|may|are welcome|welcome|also|only))?|no (?:prior |previous |work )?experience (?:is )?(?:needed|required|necessary)|entry[- ]level|recent graduates?|fresh graduates?|experience (?:is )?not (?:needed|required|necessary)|0 years?)\b/i;

function toNumber(text: string): number {
  const word = NUMBER_WORDS.indexOf(text.toLowerCase());
  return word === -1 ? Number(text) : word;
}

const inYears = (value: number, unit = "") => (/^month/i.test(unit) ? Math.round((value / 12) * 10) / 10 : value);

function readSentence(sentence: string, labelled: boolean): Omit<YearsAsked, "line"> | null {
  const range = sentence.match(RANGE);
  if (range) {
    const min = inYears(toNumber(range[1]), range[2] ?? range[4]);
    const max = inYears(toNumber(range[3]), range[4]);
    if (max >= min && max <= 40) return { min, max, text: range[0].trim() };
  }
  const upTo = sentence.match(UP_TO);
  if (upTo) return { min: 0, max: inYears(toNumber(upTo[1]), upTo[2]), text: upTo[0].trim() };
  const single = sentence.match(SINGLE);
  if (single) {
    const min = inYears(toNumber(single[1]), single[2]);
    if (min <= 30) return { min, max: null, text: single[0].trim() };
  }
  if (labelled) {
    const bare = sentence.trim().match(LABELLED_BARE);
    if (bare) {
      const [low, high] = sentence.split(/-|–|to/).map((part) => toNumber(part.trim()));
      return { min: low, max: high, text: `${sentence.trim()} years` };
    }
  }
  return null;
}

/**
 * Finds how much experience the advert asks for. When it gives several numbers
 * ("6+ years in backend, at least 3 in Java") the largest one is the general requirement.
 */
export function readYears(lines: AdvertLine[], title = ""): YearsAsked | null {
  const found: YearsAsked[] = [];
  let freshers: YearsAsked | null = null;

  for (const line of lines) {
    if (line.section === "about" || line.section === "legal" || line.section === "benefits") continue;
    for (const sentence of sentencesOf(line.text)) {
      const fresh = sentence.match(FRESHERS);
      if (fresh && !/\bnot (?:for|open to) freshers|no freshers|freshers? (?:please )?(?:do not|don't|need not|should not)/i.test(sentence)) {
        freshers ??= { min: 0, max: 1, text: fresh[0].trim(), line: line.text };
      }
      const labelled = /^(?:work |required |total |relevant |minimum )?(?:experience|exp)\b/i.test(sentence) || /^\d+\s*(?:-|–|to)\s*\d+\s*(?:years|yrs)\.?$/i.test(sentence);
      const aboutWork = labelled || ABOUT_WORK.test(sentence);
      const asked = readSentence(sentence.replace(/^(?:work |required |total |relevant |minimum )?(?:experience|exp)(?: required)?\s*[:–-]\s*/i, ""), labelled);
      if (!asked) continue;
      const inRequirements = line.section === "must";
      if (OTHER_MEANING.test(sentence) && !aboutWork) continue;
      if (/\b(?:\d+|over|more than)\+? years of (?:excellence|legacy|trust|experience (?:and|with a presence|serving))/i.test(sentence) || /\b(?:we|our|company|leading|provider|clients)\b/i.test(sentence) && line.section === "top" && !/\b(?:looking|need|require|candidate|you|must|seeking|hiring)\b/i.test(sentence)) continue;
      if (/\b(?:bond|service agreement|contract|age limit|years old)\b/i.test(sentence)) continue;
      // "3 months" on its own is the length of an internship.
      const aloneInYears = line.text.length < 24 && !/month/i.test(asked.text);
      // "Fresher / 0-2 years" says the same as "0-2 years of experience".
      const besideFreshers = Boolean(fresh) && !/month/i.test(asked.text);
      if (aboutWork || (inRequirements && !/month/i.test(asked.text)) || aloneInYears || besideFreshers) found.push({ ...asked, line: line.text });
    }
  }

  const titleAsk = readSentence(title, false);
  if (titleAsk && !found.length) return { ...titleAsk, line: title };
  if (!found.length) return freshers;
  const best = found.reduce((top, item) => (item.min > top.min ? item : top));
  // "0-2 years, freshers can apply" is an entry job even when another line names a number.
  return freshers && best.min <= 1 ? { ...best, min: 0 } : best;
}
