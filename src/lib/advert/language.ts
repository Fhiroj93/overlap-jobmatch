/** Tells which language a text is in. We can only read English adverts well, so the visitor should know. */

const SCRIPTS: [string, RegExp][] = [
  ["Hindi or Marathi", /[\u0900-\u097f]/g],
  ["Bengali", /[\u0980-\u09ff]/g],
  ["Punjabi", /[\u0a00-\u0a7f]/g],
  ["Gujarati", /[\u0a80-\u0aff]/g],
  ["Odia", /[\u0b00-\u0b7f]/g],
  ["Tamil", /[\u0b80-\u0bff]/g],
  ["Telugu", /[\u0c00-\u0c7f]/g],
  ["Kannada", /[\u0c80-\u0cff]/g],
  ["Malayalam", /[\u0d00-\u0d7f]/g],
  ["Arabic or Urdu", /[\u0600-\u06ff]/g],
  ["Russian or a related language", /[\u0400-\u04ff]/g],
  ["Greek", /[\u0370-\u03ff]/g],
  ["Thai", /[\u0e00-\u0e7f]/g],
  ["Korean", /[\uac00-\ud7af]/g],
  ["Japanese", /[\u3040-\u30ff]/g],
  ["Chinese", /[\u4e00-\u9fff]/g],
];

/** Small words that are common in one language and rare in the others. */
const COMMON: Record<string, string[]> = {
  English: "the and of to in for with you we our are is on will your have as be or an at from this".split(" "),
  German: "und der die das für mit wir ist ein eine einen sie du deine dein zu im von den auf sind nicht oder als bei unsere unser".split(" "),
  French: "et le la les des pour avec nous vous est une un du dans sur votre notre sont vos nos au aux en qui".split(" "),
  Spanish: "y el la los las para con nosotros es una un del en su nuestro que por se como más experiencia tus".split(" "),
  Portuguese: "e o os as para com nós é uma um do da dos das em seu nosso que por você não experiência ou".split(" "),
  Italian: "e il lo gli per con noi è una un del della di che nel tuo nostro sono alla esperienza o".split(" "),
  Dutch: "en de het voor met wij je is een van op ons onze jouw zijn bij als niet naar jij ervaring".split(" "),
  Polish: "i w na z do dla się jest oraz nasz od jak nie po doświadczenie praca lub przez".split(" "),
  Indonesian: "dan yang untuk dengan di kami adalah dari pada akan atau anda memiliki pengalaman dalam".split(" "),
};

/** The English name of the language, or null when the text is English or too short to tell. */
export function detectOtherLanguage(text: string): string | null {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  if (letters < 30) return null;
  for (const [name, pattern] of SCRIPTS) {
    if ((text.match(pattern)?.length ?? 0) > letters * 0.25) return name;
  }
  const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];
  if (words.length < 12) return null;
  const counts = new Map<string, number>();
  for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
  const scores = Object.entries(COMMON)
    .map(([name, list]) => ({ name, share: list.reduce((sum, word) => sum + (counts.get(word) ?? 0), 0) / words.length }))
    .sort((a, b) => b.share - a.share);
  const english = scores.find((item) => item.name === "English")?.share ?? 0;
  const [best] = scores;
  return best.name !== "English" && best.share > 0.08 && best.share > english * 1.4 ? best.name : null;
}
