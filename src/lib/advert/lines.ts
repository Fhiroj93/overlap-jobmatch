import { cleanText } from "@/lib/documents/read-document";

/** More than any real advert. Anything longer is cut so a huge paste cannot freeze the page. */
export const MAX_ADVERT_LENGTH = 40_000;

const BULLET = /^\s*(?:[•●▪◦‣▸►➤➔→✓✔☑✅◆♦■□·*–—-]+|\(?\d{1,2}[.)]|\(?[a-h]\))\s+/u;
const PICTURES = /[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\u{FE0F}\u{20E3}]/gu;

/** Words that end with a dot without ending a sentence. */
const ABBREVIATION = /(?:^|[\s(/])(?:[A-Za-z]|e\.g|i\.e|etc|rs|inr|pvt|ltd|inc|co|sr|jr|st|dr|mr|mrs|ms|no|vs|approx|min|max|yrs?|exp|dept|govt|[BM]\.?(?:Tech|Sc|Com|Ed|Pharm|Arch|Phil)|Ph\.D|[BM]\.[EA])$/i;

/** Headings that people type in the middle of a paragraph: "... Requirements: two years of ..." */
const INLINE_HEADING =
  /(?<=[.;!?)\]]\s*|\s{2,})(?=(?:(?:key |main |job |your |essential |minimum |required |preferred |desired )?(?:responsibilities|requirements?|qualifications?|skills?(?: required)?|duties|eligibility|experience|education)|nice to have|good to have|must have|bonus|perks|benefits|salary|stipend|location|how to apply|about (?:us|the (?:role|company|job)))\s*[:–-]\s)/gi;

export interface PlainLine {
  text: string;
  bullet: boolean;
}

function stripHtml(text: string): string {
  if ((text.match(/<\/?(?:p|li|br|div|ul|ol|h\d|span|strong|b)\b[^>]*>/gi) ?? []).length < 3) return text;
  return text
    .replace(/<(?:script|style)\b[\s\S]*?<\/(?:script|style)>/gi, "")
    .replace(/<li\b[^>]*>/gi, "\n• ")
    .replace(/<\/?(?:p|br|div|ul|ol|h\d|tr)\b[^>]*>/gi, "\n")
    .replace(/<[^>]{0,400}>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;/g, "'");
}

/** Splits a paragraph into sentences without breaking "B.Tech", "Rs. 5,000" or "e.g. React". */
export function sentencesOf(text: string): string[] {
  const parts: string[] = [];
  let from = 0;
  for (const match of text.matchAll(/[.!?]+["”')]?\s+(?=["“'(]?[A-Z0-9])/g)) {
    const before = text.slice(from, match.index);
    if (match[0][0] === "." && ABBREVIATION.test(before)) continue;
    parts.push(text.slice(from, match.index + match[0].length).trim());
    from = match.index + match[0].length;
  }
  parts.push(text.slice(from).trim());
  return parts.filter(Boolean);
}

/** Turns whatever was pasted into tidy lines. Long paragraphs become one line for each sentence. */
export function toLines(input: string): PlainLine[] {
  const text = stripHtml(cleanText(input.slice(0, MAX_ADVERT_LENGTH)))
    .replace(/\r\n?/g, "\n")
    // Chat apps and Markdown mark bold text with stars and headings with #.
    .replace(/(^|[\s(])(\*{1,3}|_{1,2})(?=\S)([^*_\n]+?)\2(?=[\s.,;:!?)]|$)/gm, "$1$3")
    .replace(/^\s*#{1,5}\s+/gm, "")
    .replace(/\s+[•●▪]\s+/g, "\n• ");

  const lines: PlainLine[] = [];
  for (const raw of text.split("\n")) {
    const withoutPictures = raw.replace(PICTURES, " ").replace(/[ \t]+/g, " ").trim();
    if (!withoutPictures) continue;
    const bullet = BULLET.test(`${withoutPictures} `) || (raw !== raw.replace(PICTURES, "") && /^\s*\p{Extended_Pictographic}/u.test(raw));
    const body = withoutPictures.replace(BULLET, "").trim();
    if (!body || !/[\p{L}\p{N}]/u.test(body)) continue;
    const pieces = body.length > 200 || INLINE_HEADING.test(body) ? body.split(INLINE_HEADING).flatMap(sentencesOf) : [body];
    INLINE_HEADING.lastIndex = 0;
    for (const piece of pieces) if (piece.trim()) lines.push({ text: piece.trim().slice(0, 1200), bullet });
  }
  return lines;
}
