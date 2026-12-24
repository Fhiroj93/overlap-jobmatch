import { kindOfText, splitJobs } from "@/lib/advert/kind";
import type { Advert } from "@/lib/advert/types";
import type { ResumeFacts } from "@/lib/match/facts";
import { plural } from "@/lib/text/words";

/** Something we noticed in a pasted text, with one button that helps. */
export interface Advice {
  id: "swapped" | "several" | "language" | "thin" | "empty" | "no-skills";
  text: string;
  action?: { label: string; kind: "swap" | "split" };
}

export function adviseResume(text: string, facts: ResumeFacts | null, jobText: string): Advice | null {
  if (!facts) return null;
  if (kindOfText(text) === "advert") {
    const other = kindOfText(jobText) !== "advert";
    return { id: "swapped", text: "This looks like a job advert.", action: { label: other && jobText.trim() ? "Swap the two texts" : "Move it to the job side", kind: "swap" } };
  }
  if (facts.wordCount >= 25 && !facts.skills.length) return { id: "no-skills", text: "We found no skills here. Paste the whole résumé, with your work, projects and skills." };
  return null;
}

export function adviseJob(text: string, advert: Advert | null, resumeText: string, freeJobs: number): Advice | null {
  if (!advert) return null;
  if (kindOfText(text) === "resume" && kindOfText(resumeText) !== "resume") {
    return { id: "swapped", text: "This looks like a résumé.", action: { label: resumeText.trim() ? "Swap the two texts" : "Move it to your side", kind: "swap" } };
  }
  const jobs = splitJobs(text).length;
  if (jobs > 1 && freeJobs > 0) return { id: "several", text: `There are ${jobs} jobs in this text.`, action: { label: `Split into ${plural(Math.min(jobs, freeJobs + 1), "job")}`, kind: "split" } };
  if (advert.otherLanguage) return { id: "language", text: `This advert seems to be in ${advert.otherLanguage}. We can only read English well, so translate it first for a fair number.` };
  if (advert.wordCount >= 4 && advert.detail === "empty") return { id: "empty", text: "This does not say what they need. Paste the full job description." };
  if (advert.detail === "thin") return { id: "thin", text: "This advert is very short, so the number will only be a rough idea." };
  return null;
}
