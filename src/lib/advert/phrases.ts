import { capitalise, contentWords, isStopWord, sameWord } from "@/lib/text/words";

/**
 * Finds what an advert asks for in words that are not in our list of skills, so the tool also works for a
 * beekeeper or a wedding planner. It is careful: a strange phrase in the result is worse than a missing one.
 */

/** "Experience with ..." and friends. What follows is usually the thing they want. */
const CUE =
  /\b(?:(?:hands[- ]on |practical |working |proven |prior |previous |strong |solid |good |basic |sound |deep |in[- ]depth |thorough |excellent |professional )*(?:experience|knowledge|understanding|expertise|background|exposure|familiarity|proficiency|competence|skills?|command|grasp|training|qualification)\s+(?:in|with|of|on|using|working with|working in)|(?:familiar|proficient|skilled|experienced|comfortable|expert|trained|certified|qualified)\s+(?:in|with|at|on)|knows? (?:how to|about)|able to use|ability to use)\s+(?:the |a |an |using |working (?:with|in|on) )?/gi;

const LEADING = /^(?:(?:a|an|the|any|some|all|our|your|other|various|different|relevant|related|similar|modern|latest|new|good|strong|excellent|basic|advanced|sound|solid|deep|proven|general|common|popular|multiple|key|major|both|using|handling|managing|working with|working in|doing)\s+)+/i;
const TRAILING = /(?:\s+(?:skills?|experience|knowledge|preferred|required|mandatory|essential|desirable|desired|plus|etc|environment|industry|domain|sector|role|roles|field|fields|setting|principles|concepts|fundamentals|basics|tools?|systems?|techniques|processes|practices|procedures|is|are|will|would|and|or|in|of|for|with|to|on|at|as|be|a|an|the))+$/i;

/** Words that say nothing about a skill on their own. */
const EMPTY = new Set(
  "team teams people work working job role company business industry environment field area areas world day time years year months experience experienced knowledge skill skills ability abilities candidate candidates person office things things customer customers client clients user users project projects product products service services process processes system systems tool tools solution solutions quality best great good high level fast paced growing dynamic modern similar related relevant following various one two three any multiple least minimum plus record track proven degree bachelor master graduate graduation university college school language languages english hindi written verbal spoken communication interpersonal organisational organizational analytical attitude mindset passion motivation willingness deadlines deadline detail details initiative independently full part start end own new use using like well sector domain standards standard".split(
    " ",
  ),
);

export interface Phrase {
  label: string;
  options: string[];
}

function tidy(text: string): string {
  return text
    .replace(/[(\[].*$/, "")
    .replace(LEADING, "")
    .replace(TRAILING, "")
    .replace(/[^\p{L}\p{N}&+/ '’-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isUseful(phrase: string): boolean {
  const words = contentWords(phrase).filter((word) => !EMPTY.has(word) && !/^\d+$/.test(word));
  return words.length >= 1 && phrase.split(" ").length <= 5 && phrase.length >= 4 && phrase.length <= 48;
}

/** Reads one clause such as "Knowledge of retail or food business" and returns what it asks for. */
export function phrasesIn(clause: string): Phrase[] {
  const found: Phrase[] = [];
  // "3 years of experience in backend development" is about experience, which is scored on its own.
  if (/\b(?:\d+|one|two|three|four|five|six|seven|eight|ten)\s*\+?\s*(?:-|to)?\s*\d*\s*(?:years?|yrs?)\b/i.test(clause)) return found;
  for (const cue of clause.matchAll(CUE)) {
    const rest = clause.slice(cue.index + cue[0].length).split(/[.;:,(–—]|\s-\s|\b(?:who|which|that|because|while|where|when|so that|in order|to (?:help|support|ensure|build|create|deliver|make)|for (?:data|our|your|the|a|an)|is|are|will|would|preferred|required|including|such as)\b/i)[0];
    const parts = rest.split(/\s+(?:and|&)\s+/i).slice(0, 3);
    for (const part of parts) {
      const options = part
        .split(/\s+or\s+|\s*\/\s*/i)
        .map(tidy)
        .filter(isUseful);
      if (!options.length) continue;
      found.push({ label: capitalise(options.join(" or ")), options });
    }
  }
  return found;
}

/** True when every important word of the phrase is in the line, in any form ("prepared orders" and "order preparation"). */
export function lineShowsPhrase(line: string, phrase: string): boolean {
  const wanted = contentWords(phrase).filter((word) => !EMPTY.has(word));
  if (!wanted.length) return false;
  const present = contentWords(line);
  const hits = wanted.filter((word) => present.some((other) => sameWord(word, other))).length;
  return hits === wanted.length || (wanted.length >= 4 && hits >= wanted.length - 1);
}

/** Two- and three-word terms that the advert repeats in different lines, for example "saree draping". */
export function repeatedPhrases(lines: string[]): Phrase[] {
  const seenIn = new Map<string, { label: string; lines: Set<number> }>();
  lines.forEach((line, index) => {
    const tokens = line.split(/[^\p{L}\p{N}&'’-]+/u).filter(Boolean);
    for (let size = 2; size <= 3; size++) {
      for (let at = 0; at + size <= tokens.length; at++) {
        const slice = tokens.slice(at, at + size);
        const lower = slice.map((word) => word.toLowerCase());
        if (lower.some((word) => isStopWord(word) || EMPTY.has(word) || word.length < 3 || /^\d/.test(word))) continue;
        const key = lower.map((word) => word.replace(/s$/, "")).join(" ");
        const entry = seenIn.get(key) ?? { label: slice.join(" "), lines: new Set<number>() };
        entry.lines.add(index);
        seenIn.set(key, entry);
      }
    }
  });
  return [...seenIn.values()]
    .filter((entry) => entry.lines.size >= 3)
    .map((entry) => ({ label: capitalise(entry.label.toLowerCase()), options: [entry.label] }))
    .slice(0, 4);
}
