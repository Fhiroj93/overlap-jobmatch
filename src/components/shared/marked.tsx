import { splitMarks } from "@/lib/text/mark";

interface MarkedProps {
  text: string;
  /** The words to print in another ink. */
  words: readonly string[];
  /** "both": you have it and they ask for it. "job": only they ask for it. */
  ink?: "both" | "job";
}

/** A quote in which the words that count are printed over with ink. */
export function Marked({ text, words, ink = "both" }: MarkedProps) {
  return splitMarks(text, words).map((piece, index) =>
    piece.marked ? (
      <mark key={index} className="mark" data-ink={ink}>
        {piece.text}
      </mark>
    ) : (
      piece.text
    ),
  );
}
