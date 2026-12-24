import { isTechnology, relationOf, skillNamed } from "@/lib/resume/skills";
import { contentWords, sameWord } from "@/lib/text/words";
import type { Comparison } from "./score";
import type { Item } from "./what-if";

/** They say "PostgreSQL", you wrote "Postgres". Same thing, but a search for their word will not find you. */
export interface Rewrite {
  id: string;
  theirs: string;
  mine: string;
  /** Your line as it is now. */
  before: string;
  /** The same line with their word in it, ready to copy. Missing when it is better to add the word to the skills list. */
  after?: string;
}

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9+#]/g, "");
/** "Report" and "reports", "REST API" and "REST APIs": no need to change anything. */
const nearlySame = (a: string, b: string) => plain(a).replace(/s$/, "") === plain(b).replace(/s$/, "");

function hasWord(text: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/s$/i, "s?");
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "iu").test(text);
}

function rewriteFor(item: Item, resumeText: string): Rewrite | null {
  const { requirement, finding } = item;
  if (requirement.kind !== "skill" || !finding.proof || finding.via || (finding.status !== "shown" && finding.status !== "named")) return null;
  const skill = skillNamed(finding.option ?? "");
  if (!skill) return null;
  // Other fields use whole sentences, so only the proper name of the skill is worth copying there.
  const theirs = requirement.written.filter((word) => skillNamed(word)?.name === skill.name && relationOf(word) === "same" && (isTechnology(skill) || plain(word) === plain(skill.name)));
  const [mine] = finding.proof.words.filter((word) => skillNamed(word)?.name === skill.name && relationOf(word) === "same");
  if (!theirs.length || !mine || theirs.some((word) => hasWord(resumeText, word) || nearlySame(word, mine) || contentWords(word).some((part) => contentWords(mine).some((other) => sameWord(part, other))))) return null;

  const before = finding.proof.text;
  const at = before.indexOf(mine);
  // "K8s" can become "Kubernetes (K8s)" in place. "Managed a class" cannot simply turn into "Classroom management".
  const after = isTechnology(skill) && at >= 0 ? `${before.slice(0, at)}${theirs[0]} (${mine})${before.slice(at + mine.length)}` : undefined;
  return { id: requirement.id, theirs: theirs[0], mine, before, after };
}

export function findRewrites(comparison: Comparison): Rewrite[] {
  return comparison.items.flatMap((item) => rewriteFor(item, comparison.facts.text) ?? []);
}

/** A sentence to fill in for something that is only named. The gaps are marked, because only the visitor knows the facts. */
export function lineToShow(label: string): string {
  return `Used ${label} to [what you did] for [who used it], which [what changed, with a number].`;
}
