import type { LearningList } from "@/data/learning/types";
import { sayAsked, sayYears } from "@/lib/match/experience";
import type { Comparison } from "@/lib/match/score";
import { afterChange, isIn, type Change } from "@/lib/match/what-if";
import { plural } from "@/lib/text/words";

export interface Topic {
  id: string;
  label: string;
  /** The line of the résumé they will ask about. */
  quote?: string;
  questions: string[];
  /** For gaps: an honest answer with blanks to fill in. */
  answer?: string;
}

/** Different questions about your own lines, so that the list does not repeat itself. */
const ABOUT_YOUR_WORK = ["What was the hardest part, and how did you solve it?", "What did you do yourself, and what did others do?", "How do you know that it worked?", "What would you do differently today?", "Why did you do it this way?"];

export function readTopics(comparison: Comparison, change: Change, questions: Record<string, readonly [string, string]>, learning: LearningList, limit = 5): { have: Topic[]; gaps: Topic[] } {
  const after = afterChange(comparison.items, change);
  const byWeight = [...comparison.items].sort((a, b) => Number(b.requirement.importance === "must") - Number(a.requirement.importance === "must") || b.requirement.weight - a.requirement.weight);
  const have: Topic[] = [];
  const gaps: Topic[] = [];
  const usedQuotes = new Set<string>();

  for (const { requirement, finding } of byWeight) {
    const known = requirement.options.find((option) => questions[option]);
    const about = known ? questions[known] : undefined;
    const state = after.get(requirement.id)?.state ?? "missing";
    if (isIn(state) && state === "shared") {
      if (have.length >= limit) continue;
      const quote = finding.proof && finding.status === "shown" && finding.proof.place !== "certificate" ? finding.proof.text : undefined;
      const fresh = quote && !usedQuotes.has(quote) ? quote : undefined;
      if (!fresh && !about) continue;
      if (fresh) usedQuotes.add(fresh);
      have.push({ id: requirement.id, label: requirement.label, quote: fresh, questions: [...(fresh ? [ABOUT_YOUR_WORK[have.length % ABOUT_YOUR_WORK.length]] : []), ...(about ?? [])].slice(0, 2) });
    } else if (!isIn(state) && gaps.length < limit) {
      const hours = learning[known ?? requirement.options[0]]?.[0];
      const close = finding.via && finding.status === "close" ? `I know ${finding.via.skill}, which is close.` : "The closest thing I have done is [what you did].";
      gaps.push({
        id: requirement.id,
        label: requirement.label,
        questions: [`Have you worked with ${requirement.label}?`, ...(about ?? [])].slice(0, 2),
        answer: `“Not at work yet. ${close} I have started to learn it: [what you have already tried].${hours ? ` I think I need about ${plural(hours, "hour")} for the basics.` : ""}”`,
      });
    }
  }

  const { advert, experience } = comparison;
  const years = change.years ?? experience.years;
  if (advert.years && years !== null && experience.gapYears > 0.2) {
    gaps.unshift({
      id: "experience",
      label: "Experience",
      questions: [`We ask for ${sayAsked(advert)}, you have ${sayYears(years)}. Why should we talk to you?`],
      answer: "“You are right, I have less time in the job. In that time I [your best result, with a number]. I learn fast: [an example]. I can start with [a task from the advert] in the first week.”",
    });
  }
  return { have, gaps };
}
