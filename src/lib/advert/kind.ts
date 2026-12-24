/** Is this text a résumé or an advert? People paste them into the wrong box, and that should not be a dead end. */

const RESUME_SIGNS: [number, RegExp][] = [
  [2, /\b(?:linkedin\.com\/in\/|github\.com\/[\w-]+)/i],
  [2, /^\s*(?:work |professional )?experience\s*:?\s*$/im],
  [1.5, /^\s*(?:academic |personal |key )?projects?\s*:?\s*$/im],
  [1.5, /^\s*education\s*:?\s*$/im],
  [1.5, /\b(?:career objective|professional summary|curriculum vitae|declaration|date of birth|languages known|hobbies)\b/i],
  [1, /\bcgpa\b/i],
  [2, /(?:\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(?:19|20)\d{2}|\b(?:19|20)\d{2})\s*(?:-|–|—|to)\s*(?:present|current|now|till date|(?:[a-z]{3,9}\.?\s+)?(?:19|20)\d{2})/i],
  [1.5, /^\s*(?:[•*-]\s*)?(?:built|led|developed|designed|managed|created|reduced|increased|improved|wrote|handled|taught|maintained|prepared|implemented|organi[sz]ed)\b/im],
  [1, /\b(?:my|i am|i have|i['’]m)\b/i],
];

const ADVERT_SIGNS: [number, RegExp][] = [
  [2.5, /\b(?:we(?:['’]re| are) (?:looking|hiring|seeking)|looking for (?:a|an|someone)|is (?:hiring|looking for|seeking)|(?:urgent(?:ly)? )?(?:hiring|required|wanted|vacancy|walk-?in)\b)/i],
  [2, /\b(?:you will|you['’]ll|your responsibilities|what you|who you are|you have)\b/i],
  [2, /\b(?:apply|applicants?|candidates?|send (?:your|us) (?:cv|resume|résumé))\b/i],
  [1.5, /\b(?:responsibilities|requirements|qualifications|job description|about the (?:role|job)|eligibility|skills required|key skills)\b/i],
  [1.5, /\b(?:salary|ctc|lpa|stipend|perks|benefits|compensation)\b/i],
  [1.5, /\b(?:nice to have|good to have|must have|preferred|\d\s*\+\s*years|(?:minimum|at least) \w+ years?|\d+\s*(?:-|to)\s*\d+\s*(?:years|yrs))\b/i],
  [1, /\b(?:join (?:us|our)|our (?:team|company|clients)|equal opportunity|immediate joiner|notice period)\b/i],
];

const total = (signs: [number, RegExp][], text: string) => signs.reduce((sum, [points, pattern]) => sum + (pattern.test(text) ? points : 0), 0);

export type TextKind = "resume" | "advert" | "unclear";

export function kindOfText(text: string): TextKind {
  if (text.trim().split(/\s+/).length < 8) return "unclear";
  const resume = total(RESUME_SIGNS, text);
  const advert = total(ADVERT_SIGNS, text);
  if (resume >= 4 && resume > advert + 1.5) return "resume";
  if (advert >= 3 && advert > resume + 1) return "advert";
  return "unclear";
}

const JOB_START = /^\s*(?:\(?\d{1,2}[.)]\s*)?(?:(?:job )?(?:title|position|role|designation|opening|vacancy|profile)\s*(?:no\.?\s*)?\d*\s*[:–-]\s*\S.*)$/gim;

/** Splits "1. Job title: ... 2. Job title: ..." into one text for each job. Returns one item when there is only one job. */
export function splitJobs(text: string): string[] {
  const starts = [...text.matchAll(JOB_START)].filter((match) => !/^\s*(?:job )?(?:title|role|position)\s*[:–-]\s*(?:of|in|at)\b/i.test(match[0]));
  const names = new Set(starts.map((match) => match[0].replace(/^[^:–-]*[:–-]\s*/, "").toLowerCase().trim()));
  if (starts.length < 2 || names.size < 2) return [text];
  const parts = starts.map((match, index) => text.slice(match.index, starts[index + 1]?.index ?? text.length).trim());
  // "Title: Accountant" followed by "Role: Accounts" is one job. Real lists have something to say about each job.
  if (parts.some((part) => part.split(/\s+/).length < 8)) return [text];
  const intro = text.slice(0, starts[0].index).trim();
  const outro = parts.at(-1)?.match(/\n\s*(?:send|apply|interested|contact|email|mail)\b[\s\S]*$/i)?.[0] ?? "";
  return parts.map((part, index) => [intro, part, index < parts.length - 1 ? outro.trim() : ""].filter(Boolean).join("\n"));
}
