import { readAdvert } from "@/lib/advert/read-advert";
import type { Advert } from "@/lib/advert/types";
import { readPlainText } from "@/lib/documents/read-document";
import { readFacts, type ResumeFacts } from "@/lib/match/facts";
import { compare, type Comparison } from "@/lib/match/score";
import type { Change } from "@/lib/match/what-if";
import type { SavedChange } from "./store";

/** Keeps the last few answers, because the same text is asked for again on every small change of the page. */
function remember<T>(work: (text: string) => T, limit = 12): (text: string) => T {
  const known = new Map<string, T>();
  return (text) => {
    const found = known.get(text);
    if (found !== undefined) return found;
    const result = work(text);
    known.set(text, result);
    if (known.size > limit) known.delete(known.keys().next().value as string);
    return result;
  };
}

/** Null for an empty text. */
export const factsOf = remember((text: string): ResumeFacts | null => (text.trim() ? readFacts(readPlainText(text)) : null));
export const advertOf = remember((text: string): Advert | null => (text.trim() ? readAdvert(text) : null));

const pairs = new WeakMap<ResumeFacts, WeakMap<Advert, Comparison>>();

export function comparisonOf(resume: string, job: string): Comparison | null {
  const [facts, advert] = [factsOf(resume), advertOf(job)];
  if (!facts || !advert) return null;
  const known = pairs.get(facts) ?? new WeakMap<Advert, Comparison>();
  pairs.set(facts, known);
  const found = known.get(advert) ?? compare(facts, advert);
  known.set(advert, found);
  return found;
}

export function toChange(saved: SavedChange | undefined): Change {
  return { learned: new Set(saved?.learned), dropped: new Set(saved?.dropped), ...(saved?.years === undefined ? {} : { years: saved.years }) };
}
