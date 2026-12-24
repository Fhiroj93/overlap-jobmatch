import type { SkillHit } from "@/lib/resume/skills";

export interface OptionGroup {
  hits: SkillHit[];
  /** "or a similar tool" */
  openEnded: boolean;
}

/** Pairs people write with a slash although they want both. */
const BOTH = new Set(["HTML/CSS", "CSS/HTML", "Node.js/Express", "Git/GitHub", "UI design/UX design", "MongoDB/Express"]);

const OR = /^\s*(?:,?\s*(?:and\/or|or|\/|\bor\s+(?:even|maybe|at least|a|an|any))\s*)$/i;
const SLASH = /^\s*\/\s*$/;
const COMMA = /^\s*(?:[,;|•·]|, etc\.?,?)\s*$/;
const AND = /^\s*(?:,?\s*(?:and|&|\+|plus|as well as|with)|,)\s*(?:the|a|an|good|strong|basic|some|also)?\s*$/i;

/** "such as", "e.g.": what follows are examples, so one of them is enough. */
const EXAMPLES = /\b(?:such as|like|e\.?g\.?|for example|for instance|any (?:one )?(?:of|language|tool|framework|database)[^:]{0,20}:?|at least one[^:]{0,24}:?|one or more[^:]{0,24}:?|either|one of)\s*[:(,]?\s*(?:the following\s*:?)?\s*$/i;
const AND_SIMILAR = /\b(?:or|and)\s+(?:a |an |any |other )?(?:similar|equivalent|comparable|related|relevant|other)\b|\bor (?:something )?(?:similar|equivalent)|\betc\b/i;

type Glue = "or" | "and" | "comma" | "none";

function glueBetween(text: string, left: SkillHit, right: SkillHit): Glue {
  if (OR.test(text)) return SLASH.test(text) && BOTH.has(`${left.name}/${right.name}`) ? "and" : "or";
  if (COMMA.test(text)) return "comma";
  if (AND.test(text)) return "and";
  return "none";
}

/**
 * Works out which skills in one clause are alternatives.
 * "Python, Java or Go" is one requirement with three options. "PostgreSQL or MySQL, Redis and Kafka" is three requirements.
 */
export function groupOptions(clause: string, found: SkillHit[]): OptionGroup[] {
  const hits = [...found].sort((a, b) => a.index - b.index);
  const groups: OptionGroup[] = [];
  let run: SkillHit[] = [];
  let glues: Glue[] = [];

  const closeRun = () => {
    if (!run.length) return;
    const start = run[0].index;
    const last = run.at(-1) as SkillHit;
    const end = last.index + last.written[0].length;
    const examples = EXAMPLES.test(clause.slice(0, start));
    const openEnded = AND_SIMILAR.test(clause.slice(end, end + 40));
    const hasAnd = glues.includes("and");
    const hasOr = glues.includes("or");

    // "A, B or C": the word stands before the last one, so all of them are alternatives.
    if (run.length > 1 && (examples || (glues.at(-1) === "or" && !hasAnd))) groups.push({ hits: run, openEnded });
    else if (hasOr) {
      // "A or B, C and D": only the direct neighbours of "or" belong together.
      let current = [run[0]];
      glues.forEach((glue, index) => {
        if (glue === "or") current.push(run[index + 1]);
        else {
          groups.push({ hits: current, openEnded: false });
          current = [run[index + 1]];
        }
      });
      groups.push({ hits: current, openEnded });
    } else run.forEach((hit) => groups.push({ hits: [hit], openEnded: openEnded && (examples || run.length === 1) }));
    run = [];
    glues = [];
  };

  for (const hit of hits) {
    const previous = run.at(-1);
    if (previous) {
      const glue = glueBetween(clause.slice(previous.index + previous.written[0].length, hit.index), previous, hit);
      if (glue === "none") closeRun();
      else glues.push(glue);
    }
    run.push(hit);
  }
  closeRun();
  return groups;
}
