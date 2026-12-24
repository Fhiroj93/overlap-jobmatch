import { BOTH_WAYS, PROVES } from "@/data/related-skills";
import { lineShowsPhrase } from "@/lib/advert/phrases";
import type { Requirement } from "@/lib/advert/types";
import { relationOf, skillNamed, type SkillGroup, type SkillHit } from "@/lib/resume/skills";
import { contentWords } from "@/lib/text/words";
import type { EvidenceLine, Place, ResumeFacts } from "./facts";

/**
 * shown    a job, project or certificate proves it
 * named    the word is there, but no line shows it in use
 * close    you have something related
 * missing  nothing found
 */
export type Status = "shown" | "named" | "close" | "missing";

export interface Proof {
  text: string;
  place: Place;
  where: string;
  /** The words in the line that made the match. */
  words: string[];
}

export interface Finding {
  status: Status;
  /** Share of the points, from 0 to 1. */
  credit: number;
  proof?: Proof;
  /** The skill in the résumé that stands in for the one they ask for. */
  via?: { skill: string; reason: string };
  /** Which of several options was met. */
  option?: string;
}

/** What a line is worth, by where it stands. */
export const PLACE_CREDIT: Record<Place, number> = { job: 1, project: 1, certificate: 0.8, education: 0.7, summary: 0.6, skills: 0.6, other: 0.6 };

const RELATED = new Map<string, { have: string; share: number; reason: string }[]>();
const link = (asked: string, have: string, share: number, reason: string) => RELATED.set(asked, [...(RELATED.get(asked) ?? []), { have, share, reason }]);
for (const [have, asked, share, reason = "the two are close"] of PROVES) link(asked, have, share, reason);
for (const [a, b, share, reason = "the two are close"] of BOTH_WAYS) {
  link(a, b, share, reason);
  link(b, a, share, reason);
}

/** In these fields skills are ordinary words, so "reconciled bank accounts" proves "bank reconciliation". */
const WORD_FIELDS = new Set<SkillGroup>(["Business and finance", "Healthcare and science", "Teaching", "People and support", "Marketing and sales", "Hospitality, retail and logistics", "Law, media and languages", "Engineering"]);

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9+#]/g, "");

/** A long line in a job says more than a short one, and numbers make a proof stronger. */
function proofValue(line: EvidenceLine): number {
  const words = line.text.split(" ").length;
  return PLACE_CREDIT[line.place] * 10 + (line.place === "job" ? 1 : 0) + Math.min(words, 20) / 20 + (/\d/.test(line.text) ? 0.5 : 0) - (line.place === "job" && words <= 5 ? 1.5 : 0);
}

function best(lines: { line: EvidenceLine; words: string[] }[]): { line: EvidenceLine; words: string[] } | undefined {
  return lines.reduce<{ line: EvidenceLine; words: string[] } | undefined>((top, item) => (!top || proofValue(item.line) > proofValue(top.line) ? item : top), undefined);
}

const toProof = ({ line, words }: { line: EvidenceLine; words: string[] }): Proof => ({ text: line.text, place: line.place, where: line.where, words });
const statusFor = (place: Place): Status => (place === "summary" || place === "skills" || place === "other" ? "named" : "shown");

/**
 * Compares the exact words. "Freshdesk" in the advert and "Zendesk" in the résumé lead to the same skill in our list,
 * but they are two products. The visitor should know that, and should never be told to write the other name.
 */
function wordShare(asked: string[], hit: SkillHit): { share: number; reason?: string; used?: string } {
  const theirs = asked.map((word) => ({ key: plain(word), relation: relationOf(word) }));
  const mine = hit.written.map((word) => ({ word, key: plain(word), relation: relationOf(word) }));
  if (theirs.some((a) => mine.some((b) => a.key === b.key))) return { share: 1 };
  const general = (relation: string) => relation === "same" || relation === "broader";
  if (theirs.some((a) => general(a.relation))) {
    const only = mine.every((b) => b.relation === "sibling");
    return only ? { share: 0.7, reason: "the two tools do the same job", used: mine[0].word } : { share: 1 };
  }
  // They name one product or part, the résumé has another word for the same field.
  const product = mine.find((b) => b.relation !== "same" && b.relation !== "broader");
  if (theirs.some((a) => a.relation === "sibling") || product) return { share: 0.7, reason: "the two do the same job", used: (product ?? mine[0]).word };
  return { share: 0.75, reason: "you name the wider skill, not this part of it", used: mine[0].word };
}

function findSkill(name: string, requirement: Requirement, facts: ResumeFacts): Finding {
  const skill = skillNamed(name);
  const candidates: Finding[] = [];
  const askedWords = requirement.options.length > 1 ? requirement.written.filter((word) => skillNamed(word)?.name === name) : requirement.written;

  const withSkill = facts.lines.flatMap((line) => {
    const hit = line.hits.find((item) => item.name === name);
    return hit ? [{ line, words: hit.written, hit }] : [];
  });
  const direct = best(withSkill);
  if (direct) {
    const hit = facts.skills.find((item) => item.name === name) ?? (direct as (typeof withSkill)[number]).hit;
    const { share, reason, used } = wordShare(askedWords.length ? askedWords : [name], hit);
    const line = share === 1 ? direct : (best(withSkill.filter((item) => used && item.words.includes(used))) ?? direct);
    const status = share === 1 ? statusFor(line.line.place) : "close";
    candidates.push({ status, credit: PLACE_CREDIT[line.line.place] * share, proof: toProof(line), ...(reason && used ? { via: { skill: used, reason } } : {}) });
  }

  // A word in the skills list is weak. Look for a line in a job that shows it in other words.
  if ((!direct || PLACE_CREDIT[direct.line.place] < 1) && skill && WORD_FIELDS.has(skill.group)) {
    const phrases = [name, ...askedWords].filter((phrase) => phrase.includes(" ") || phrase.length >= 6);
    const loose = best(facts.lines.filter((line) => line.place !== "skills" || phrases.some((phrase) => phrase.includes(" "))).flatMap((line) => (phrases.some((phrase) => lineShowsPhrase(line.text, phrase)) ? [{ line, words: [...new Set(phrases.flatMap(contentWords))] }] : [])));
    if (loose) candidates.push({ status: statusFor(loose.line.place), credit: PLACE_CREDIT[loose.line.place] * 0.95, proof: toProof(loose) });
  }

  for (const { have, share, reason } of RELATED.get(name) ?? []) {
    const lines = facts.lines.flatMap((line) => {
      const hit = line.hits.find((item) => item.name === have);
      return hit ? [{ line, words: hit.written }] : [];
    });
    const line = best(lines);
    if (!line) continue;
    const real = requirement.openEnded && share >= 0.5 ? Math.max(share, 0.9) : share;
    const credit = PLACE_CREDIT[line.line.place] * real;
    candidates.push({ status: real >= 0.8 ? statusFor(line.line.place) : "close", credit, proof: toProof(line), via: { skill: line.words[0], reason } });
  }
  return candidates.reduce((top, item) => (item.credit > top.credit + 0.001 ? item : top), { status: "missing", credit: 0 } as Finding);
}

function findPhrase(phrase: string, facts: ResumeFacts): Finding {
  const found = best(facts.lines.flatMap((line) => (lineShowsPhrase(line.text, phrase) ? [{ line, words: contentWords(phrase) }] : [])));
  return found ? { status: statusFor(found.line.place), credit: PLACE_CREDIT[found.line.place] * 0.9, proof: toProof(found) } : { status: "missing", credit: 0 };
}

/** How much of a requirement someone gets for free by learning other skills: Jest brings unit testing with it. */
export function shareThrough(learned: readonly string[], requirement: Requirement): number {
  const links = requirement.options.flatMap((option) => RELATED.get(option) ?? []);
  return links.reduce((top, link) => (learned.includes(link.have) ? Math.max(top, link.share) : top), 0);
}

/** Looks for one requirement in the résumé. When there are several options, the best one counts. */
export function findEvidence(requirement: Requirement, facts: ResumeFacts): Finding {
  return requirement.options
    .map((option): Finding => ({ ...(requirement.kind === "skill" ? findSkill(option, requirement, facts) : findPhrase(option, facts)), option }))
    .reduce((top, item) => (item.credit > top.credit ? item : top));
}
