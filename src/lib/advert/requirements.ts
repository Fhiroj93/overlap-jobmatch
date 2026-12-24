import { findSkills, isHardSkill, isTechnology, onlyInContext, relationOf, skillNamed, type SkillHit } from "@/lib/resume/skills";
import { joinWords, slug } from "@/lib/text/words";
import { withoutDegree } from "./education";
import { ROLE } from "./identity";
import { sentencesOf } from "./lines";
import { groupOptions } from "./options";
import { lineShowsPhrase, phrasesIn, repeatedPhrases } from "./phrases";
import type { AdvertLine, Importance, Requirement } from "./types";

const NICE_CUE =
  /\b(?:(?:a |an |big |huge |definite |strong |added |major |real )*(?:plus|bonus|advantage|asset)\b|nice to have|good to have|great to have|preferred|preferably|preferable|desirable|desired|beneficial|ideally|optional|(?:not|isn['’]t) (?:required|mandatory|necessary|essential|needed)|would be (?:great|nice|good|helpful)|will be (?:great|helpful|an advantage)|helpful)/i;
const MUST_CUE =
  /\b(?:must(?:[- ]have)?|mandatory|required|essential|compulsory|necessary|minimum|at least|proficien(?:t|cy)|expert(?:ise)? in|experience (?:in|with|of|using|working)|knowledge of|skilled in|strong|solid|proven|hands[- ]on|deep|looking for (?:a|an|someone)|we need)\b/i;
const EMPHASIS = /\b(?:must(?:[- ]have)?|mandatory|essential|compulsory|strong|expert|deep|excellent|solid|advanced|proven)\b/i;

interface Raw {
  kind: "skill" | "phrase";
  label: string;
  options: string[];
  written: string[];
  openEnded: boolean;
  importance: Importance | "work";
  emphasis: boolean;
  inTitle: boolean;
  line: string;
  position: number;
}

/** A clause has one level of importance: "React required; Docker is a plus" has two clauses. */
function clausesOf(sentence: string): string[] {
  return sentence.split(/;\s+|\s+(?:but|while|whereas)\s+|\s+[–—]\s+/).filter((part) => part.trim());
}

function importanceOf(clause: string, line: AdvertLine): Raw["importance"] {
  if (NICE_CUE.test(clause)) return "nice";
  if (line.section === "must" || line.section === "nice") return line.section;
  return MUST_CUE.test(clause) ? "must" : "work";
}

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9+#]/g, "");

/** The advert's own word when it is a real name ("Google Ads"), our name when it is only a form of it ("administer medication"). */
export function labelFor(hit: SkillHit): string {
  const written = hit.written[0];
  if (plain(written) === plain(hit.name)) return hit.name;
  const looksLikeName = written.split(/[\s/-]+/).every((word) => /[A-Z]/.test(word) || /^(?:and|of|&|\d+)$/.test(word));
  return looksLikeName && (relationOf(written) !== "same" || written.length > 4 || written.includes(" ")) ? written : hit.name;
}

function readRaw(lines: AdvertLine[], title: string | undefined, allSkills: SkillHit[]): Raw[] {
  const raw: Raw[] = [];
  const add = (text: string, line: AdvertLine, position: number, inTitle: boolean) => {
    for (const sentence of sentencesOf(text)) {
      for (const clause of clausesOf(sentence)) {
        const importance = inTitle ? "must" : importanceOf(clause, line);
        const emphasis = EMPHASIS.test(clause);
        const hits = onlyInContext(findSkills(withoutDegree(clause)), allSkills).filter(isHardSkill);
        for (const group of groupOptions(clause, hits)) {
          raw.push({
            kind: "skill",
            label: joinWords([...new Set(group.hits.map(labelFor))], "or"),
            options: group.hits.map((hit) => hit.name),
            written: group.hits.flatMap((hit) => hit.written),
            openEnded: group.openEnded,
            importance,
            emphasis,
            inTitle,
            line: line.text,
            position,
          });
        }
        if (inTitle || line.section === "top") continue;
        for (const phrase of phrasesIn(withoutDegree(clause))) {
          // Skip what the list of skills already found in the same words.
          if (hits.some((hit) => phrase.options.some((option) => lineShowsPhrase(hit.written.join(" "), option) || lineShowsPhrase(option, hit.written[0])))) continue;
          const known = phrase.options.map((option) => skillNamed(option));
          if (known.every((skill) => skill !== undefined)) {
            const names = known.map((skill) => skill.name);
            raw.push({ kind: "skill", label: joinWords(names, "or"), options: names, written: phrase.options, openEnded: false, importance, emphasis, inTitle, line: line.text, position });
          } else raw.push({ kind: "phrase", ...phrase, written: phrase.options, openEnded: false, importance, emphasis, inTitle, line: line.text, position });
        }
      }
    }
  };

  if (title) add(title.replace(/\s[-–—]\s/g, ", "), { text: title, section: "top", bullet: false }, 0, true);
  const useful = lines.filter((line) => ["top", "work", "must", "nice"].includes(line.section));
  useful.forEach((line, index) => add(line.text, line, index / Math.max(1, useful.length - 1), false));
  for (const phrase of repeatedPhrases(useful.map((line) => line.text))) {
    const line = useful.find((item) => item.text.toLowerCase().includes(phrase.options[0].toLowerCase()));
    if (line && !findSkills(phrase.label).length && !ROLE.test(phrase.label)) raw.push({ kind: "phrase", ...phrase, written: phrase.options, openEnded: false, importance: "work", emphasis: false, inTitle: false, line: line.text, position: 0.5 });
  }
  return raw;
}

/** Puts mentions of the same thing together. "Power BI or Tableau" and "Power BI, Tableau or Looker" are one requirement. */
function collect(raw: Raw[]): Raw[][] {
  const groups: { options: Set<string>; items: Raw[] }[] = [];
  const add = (item: Raw) => {
    const names = item.options.map((option) => option.toLowerCase());
    const home = groups.find(({ options, items }) => {
      if (items[0].kind !== item.kind) return false;
      const shared = names.filter((name) => options.has(name)).length;
      return names.length === 1 && options.size === 1 ? shared === 1 : names.length > 1 && options.size > 1 && shared >= Math.min(2, options.size, names.length);
    });
    if (home) {
      names.forEach((name) => home.options.add(name));
      home.items.push(item);
    } else groups.push({ options: new Set(names), items: [item] });
  };
  raw.forEach(add);

  // "Python" as a clear requirement of its own already covers "Python or R" elsewhere.
  const single = new Map(groups.filter((group) => group.options.size === 1).map((group) => [[...group.options][0], group]));
  // The other way round: "APIs in Django" under the duties adds to "Django or Flask" in the requirements.
  const lists = groups.filter((group) => group.options.size > 1 && group.items.some((item) => item.importance === "must"));
  const folded = new Set(
    groups.filter((group) => {
      if (group.options.size > 1 || group.items.some((item) => item.importance !== "work" || item.inTitle)) return false;
      const list = lists.find((other) => other.options.has([...group.options][0]));
      list?.items.push(...group.items.map((item) => ({ ...item, label: list.items[0].label, options: list.items[0].options })));
      return list !== undefined;
    }),
  );
  return groups
    .filter((group) => {
      if (folded.has(group)) return false;
      if (group.options.size === 1) return true;
      const covering = [...group.options].map((name) => single.get(name)).find((other) => other?.items.some((item) => item.importance === "must" || item.inTitle));
      if (!covering) return true;
      covering.items.push(...group.items.map((item) => ({ ...item, label: covering.items[0].label, options: covering.items[0].options, written: item.written.filter((word) => plain(word) === plain(covering.items[0].written[0])) })));
      return false;
    })
    .map((group) => group.items);
}

/**
 * "Business Development Executive, freshers welcome" names a field of work. Nobody expects a fresher to have done it before,
 * so it is no requirement of its own. A tool in the title ("React Intern") still is.
 */
function onlyTheFieldOfWork(items: Raw[], title = ""): boolean {
  return items.every((item) => (item.inTitle || (title && item.line.includes(title))) && !item.options.some((name) => {
    const skill = skillNamed(name);
    return skill !== undefined && isTechnology(skill);
  }));
}

export function readRequirements(lines: AdvertLine[], title: string | undefined, allSkills: SkillHit[], entryLevel = false): Requirement[] {
  const all = collect(readRaw(lines, title, allSkills));
  const specific = entryLevel ? all.filter((items) => !onlyTheFieldOfWork(items, title)) : all;
  const groups = specific.length ? specific : all;
  const explicit = groups.filter((items) => items.some((item) => item.importance === "must" && !item.inTitle)).length;
  const used = new Set<string>();

  return groups
    .map((items): Requirement => {
      const levels = new Set(items.map((item) => item.importance));
      const fromWorkOnly = !levels.has("must") && !levels.has("nice");
      // When the advert has a clear list of requirements, things that only appear under "what you will do" matter less.
      const importance: Importance = levels.has("must") ? "must" : levels.has("nice") ? "nice" : explicit >= 4 ? "nice" : "must";
      const main = items.find((item) => item.importance === "must" && !item.inTitle) ?? items.find((item) => !item.inTitle) ?? items[0];
      const widest = items.reduce((top, item) => (item.options.length > top.options.length ? item : top));
      const mentions = new Set(items.map((item) => item.line)).size;
      const weight =
        (1 + 0.2 * Math.min(3, mentions - 1) + 0.3 * (1 - main.position) + (items.some((item) => item.inTitle) ? 0.6 : 0) + (items.some((item) => item.emphasis) ? 0.2 : 0)) *
        (fromWorkOnly ? 0.7 : 1) *
        (main.kind === "phrase" ? 0.6 : 1);
      let id = slug(widest.label);
      while (used.has(id)) id += "-2";
      used.add(id);
      return {
        id,
        label: widest.label,
        kind: main.kind,
        options: [...new Set(items.flatMap((item) => item.options))],
        openEnded: items.some((item) => item.openEnded),
        importance,
        weight: Math.round(weight * 100) / 100,
        mentions,
        inTitle: items.some((item) => item.inTitle),
        line: main.line,
        written: [...new Set(items.flatMap((item) => item.written))],
      };
    })
    .sort((a, b) => Number(b.importance === "must") - Number(a.importance === "must") || b.weight - a.weight);
}
