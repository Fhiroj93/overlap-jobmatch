export interface TextPiece {
  text: string;
  marked: boolean;
}

/** Cuts a line into pieces, so that the words we found can be printed in another ink. Upper and lower case do not matter. */
export function splitMarks(text: string, words: readonly string[]): TextPiece[] {
  const wanted = [...new Set(words.map((word) => word.trim()).filter(Boolean))].sort((a, b) => b.length - a.length);
  if (!wanted.length) return [{ text, marked: false }];
  const pattern = new RegExp(`(${wanted.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")).join("|")})`, "giu");
  const pieces: TextPiece[] = [];
  let at = 0;
  for (const hit of text.matchAll(pattern)) {
    if (hit.index > at) pieces.push({ text: text.slice(at, hit.index), marked: false });
    pieces.push({ text: hit[0], marked: true });
    at = hit.index + hit[0].length;
  }
  if (at < text.length) pieces.push({ text: text.slice(at), marked: false });
  return pieces;
}
