import type { Advert } from "@/lib/advert/types";
import { sayYears } from "@/lib/match/experience";
import type { ResumeFacts } from "@/lib/match/facts";
import { plural } from "@/lib/text/words";

interface FoundProps {
  /** The first things we recognised, printed as labels that hang from the paper. */
  labels: string[];
  counts: string[];
  id: string;
}

export function resumeFound(facts: ResumeFacts): Omit<FoundProps, "id"> {
  const work = facts.jobs.length ? plural(facts.jobs.length, "job") : facts.projects ? plural(facts.projects, "project") : null;
  return {
    labels: facts.skills.map((skill) => skill.name),
    counts: [plural(facts.skills.length, "skill"), work, facts.years ? `${sayYears(facts.years)} of work` : null].filter((item) => item !== null),
  };
}

export function advertFound(advert: Advert): Omit<FoundProps, "id"> {
  const must = advert.requirements.filter((item) => item.importance === "must").length;
  const nice = advert.requirements.length - must;
  return {
    labels: advert.requirements.map((item) => item.label),
    counts: [plural(must, "must-have"), nice ? plural(nice, "extra") : null, advert.years ? advert.years.text : null].filter((item) => item !== null),
  };
}

/** What we recognised so far. It changes while the visitor types, so they see at once that the text was understood. */
export function Found({ labels, counts, id }: FoundProps) {
  return (
    <div className="found" id={id} role="status">
      <p className="found-counts">{counts.join(", ")}</p>
      <ul className="found-labels" aria-hidden>
        {labels.slice(0, 9).map((label) => (
          <li key={label}>{label}</li>
        ))}
      </ul>
    </div>
  );
}
