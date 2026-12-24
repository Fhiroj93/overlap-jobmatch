import type { LearningList, Resource } from "@/data/learning/types";
import { gainOf, scoreOf, type Comparison } from "@/lib/match/score";
import { afterChange, isIn, NO_CHANGE, type Change, type Item } from "@/lib/match/what-if";
import { skillNamed } from "@/lib/resume/skills";

/** One thing to learn, with everything the plan needs to know about it. */
export interface Task {
  id: string;
  label: string;
  /** Points the match goes up when this is done. */
  gain: number;
  hours: number;
  /** What to know first, and if the résumé already shows it. */
  first: { name: string; known: boolean }[];
  build: string;
  links: Resource[];
  /** False when we have no checked course and only offer places to search. */
  checked: boolean;
  /** You already know something close, so it takes less time. */
  headStart?: string;
  line: string;
}

/** For skills that are not in our data. A guess, and the page says so. */
const UNKNOWN_HOURS = 12;
/** Someone who knows a similar tool needs about this share of the time. */
const HEAD_START = 0.6;

const searchLinks = (label: string): Resource[] => [
  [`Search free courses for “${label}”, Class Central`, `https://www.classcentral.com/search?q=${encodeURIComponent(label)}`],
  ["NPTEL, free courses from the Indian Institutes of Technology", "https://nptel.ac.in/courses"],
];

function optionToLearn(item: Item, learning: LearningList): string {
  const { options } = item.requirement;
  // With "Power BI, Tableau or Looker", go on with the one they already started, or else the first one we have material for.
  return options.find((option) => option === item.finding.option && learning[option]) ?? options.find((option) => learning[option]) ?? options[0];
}

function taskFor(item: Item, comparison: Comparison, change: Change, learning: LearningList): Task {
  const name = optionToLearn(item, learning);
  const entry = learning[name];
  const known = new Set(comparison.facts.skills.map((skill) => skill.name));
  const close = item.finding.status === "close" && item.finding.credit >= 0.4 && item.finding.via;
  const [hours, first, build, ...links] = entry ?? [UNKNOWN_HOURS, [], `One small, finished example of ${name} from your own life or your college, with a page that explains what you did.`];
  // Knowing the thing you have to learn first is not a head start, it is expected.
  const headStart = close && !first.some((needed) => skillNamed(close.skill)?.name === needed) ? close.skill : undefined;
  return {
    id: item.requirement.id,
    label: item.requirement.options.length > 1 ? name : item.requirement.label,
    gain: gainOf(comparison, item, change),
    hours: Math.max(2, Math.round(hours * (headStart ? HEAD_START : 1))),
    first: first.map((needed) => ({ name: needed, known: known.has(needed) })),
    build,
    links: links.length ? links : searchLinks(name),
    checked: links.length > 0,
    headStart,
    line: item.requirement.line,
  };
}

/** Puts "Docker" before "Kubernetes" when both are in the list. */
function firstThingsFirst(tasks: Task[]): Task[] {
  const done: Task[] = [];
  const add = (task: Task, path: readonly string[]) => {
    if (done.includes(task) || path.includes(task.id)) return;
    for (const { name } of task.first) {
      const needed = tasks.find((other) => other !== task && other.label === name);
      if (needed) add(needed, [...path, task.id]);
    }
    done.push(task);
  };
  tasks.forEach((task) => add(task, []));
  return done;
}

/**
 * Everything that is missing, quick wins first: many points for few hours. Something you get for free with
 * another skill in the list is left out, for example unit testing when Jest is there.
 */
export function readTasks(comparison: Comparison, learning: LearningList, change: Change = NO_CHANGE): Task[] {
  const now = afterChange(comparison.items, change);
  const open = comparison.items
    .filter((item) => !isIn(now.get(item.requirement.id)?.state ?? "missing"))
    .map((item) => taskFor(item, comparison, change, learning))
    .sort((a, b) => b.gain - a.gain);

  const covered = new Set<string>();
  const needed = open.filter((task) => {
    if (covered.has(task.id)) return false;
    const after = afterChange(comparison.items, { ...change, learned: new Set([...change.learned, task.id]) });
    // Kubernetes would cover Docker, but you have to learn Docker first, so it stays in the list.
    const needs = new Set(task.first.map(({ name }) => name));
    for (const other of open) if (other.id !== task.id && after.get(other.id)?.state === "covered" && !needs.has(other.label)) covered.add(other.id);
    return true;
  });
  return firstThingsFirst(needed.sort((a, b) => b.gain / b.hours - a.gain / a.hours));
}

/** The match after the first task, after the first two, and so on. */
export function matchAfter(tasks: readonly Task[], comparison: Comparison, change: Change = NO_CHANGE): number[] {
  const learned = new Set(change.learned);
  return tasks.map((task) => {
    learned.add(task.id);
    return scoreOf(comparison, { ...change, learned }).total;
  });
}
