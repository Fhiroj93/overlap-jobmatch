/** Small language helpers shared by the advert reader and the matcher. */

const STOP_WORDS = new Set(
  "a an the and or of to in on for with from by at as is are be been being was were will would can could should may might must shall do does did done have has had having you your yours we our ours us they their them it its this that these those who whom which what when where why how all any both each few more most other some such no nor not only own same so than too very just also into over under up down out off about above below between through during before after again further then once here there if while per via etc e g i eg ie".split(" "),
);

export function isStopWord(word: string): boolean {
  return STOP_WORDS.has(word.toLowerCase());
}

/** Lower-case words of a text, without punctuation. */
export function wordsOf(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9]+(?:['’][a-z]+)?/g) ?? [];
}

export function contentWords(text: string): string[] {
  return wordsOf(text).filter((word) => word.length > 1 && !STOP_WORDS.has(word));
}

const ENDINGS = /(?:isations?|izations?|ations?|itions?|ments?|ances?|ences?|ings?|ions?|ers?|ors?|ives?|als?|ies|ied|ed|es|s|e|y)$/;

/** The part of a word that stays the same in "reconcile", "reconciled" and "reconciliation". Good enough for matching, not for grammar. */
export function stem(word: string): string {
  const lower = word.toLowerCase();
  if (lower.length <= 4) return lower.replace(/s$/, "");
  const cut = lower.replace(ENDINGS, "");
  return cut.length >= 4 ? cut : lower.slice(0, 4);
}

/** True for two forms of the same word: "administer" and "administration", but not "community" and "communication". */
export function sameWord(a: string, b: string): boolean {
  const [x, y] = [stem(a), stem(b)];
  if (x === y) return true;
  const shorter = Math.min(x.length, y.length);
  if (shorter < 5) return false;
  let shared = 0;
  while (shared < shorter && x[shared] === y[shared]) shared++;
  return shared === shorter && Math.abs(x.length - y.length) <= 2;
}

export function capitalise(text: string): string {
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}

/** "a, b and c" */
export function joinWords(items: readonly string[], last = "and"): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} ${last} ${items.at(-1)}`;
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** A short, stable id: "React, Vue or Angular" becomes "react-vue-or-angular". */
export function slug(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/\+/g, "-plus")
      .replace(/#/g, "-sharp")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "item"
  );
}
