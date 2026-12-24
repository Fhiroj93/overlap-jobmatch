import type { Task } from "./tasks";

export type BlockKind = "learn" | "build";

export interface Block {
  taskId: string;
  kind: BlockKind;
  hours: number;
}

export interface Day {
  date: Date;
  blocks: Block[];
}

export interface Week {
  number: number;
  start: Date;
  days: Day[];
  /** Tasks that are finished at the end of this week, from the beginning of the plan. */
  finished: string[];
}

/** The last third of the time goes into building the thing that proves it. */
const BUILD_SHARE = 1 / 3;
/** Which days to use for one to six sessions a week. 0 is Monday. */
const PATTERNS = [[5], [1, 5], [1, 3, 5], [0, 2, 4, 5], [0, 1, 3, 4, 5], [0, 1, 2, 3, 4, 5]];

/** Short sessions work better than one long day, but nobody studies in blocks of ten minutes. */
export function sessionsPerWeek(hours: number): number {
  return Math.min(6, Math.max(1, Math.round(hours / 1.6)));
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** The Monday on or after a day, so that a plan starts with a full week. */
export function nextMonday(date: Date): Date {
  return addDays(date, (8 - date.getDay()) % 7);
}

const toQuarter = (hours: number) => Math.round(hours * 4) / 4;

/** Splits the hours of a week over its study days, in quarters of an hour. */
export function weekPattern(hours: number): number[] {
  const days = PATTERNS[sessionsPerWeek(hours) - 1];
  const perDay = Array<number>(7).fill(0);
  let left = hours;
  days.forEach((day, index) => {
    const share = toQuarter(left / (days.length - index));
    perDay[day] = share;
    left -= share;
  });
  return perDay;
}

/** Lays the tasks out one after the other. Stops after `limit` weeks. */
export function makeSchedule(tasks: readonly Task[], hoursPerWeek: number, start: Date, limit = 60): Week[] {
  const queue: Block[] = tasks.flatMap((task) => {
    const build = Math.max(1, toQuarter(task.hours * BUILD_SHARE));
    return [
      { taskId: task.id, kind: "learn" as const, hours: Math.max(1, task.hours - build) },
      { taskId: task.id, kind: "build" as const, hours: build },
    ];
  });
  const pattern = weekPattern(Math.max(1, hoursPerWeek));
  const finished: string[] = [];
  const weeks: Week[] = [];

  while (queue.length && weeks.length < limit) {
    const weekStart = addDays(start, weeks.length * 7);
    const days = pattern.map((hours, index): Day => {
      const blocks: Block[] = [];
      let left = hours;
      while (left > 0.01 && queue.length) {
        const [current] = queue;
        const used = Math.min(left, current.hours);
        blocks.push({ ...current, hours: used });
        left -= used;
        current.hours -= used;
        if (current.hours < 0.01) {
          queue.shift();
          if (current.kind === "build") finished.push(current.taskId);
        }
      }
      return { date: addDays(weekStart, index), blocks };
    });
    weeks.push({ number: weeks.length + 1, start: weekStart, days, finished: [...finished] });
  }
  return weeks;
}

export const hoursOf = (day: Day) => day.blocks.reduce((sum, block) => sum + block.hours, 0);

/** 1.5 becomes "1 h 30 min". */
export function sayHours(hours: number): string {
  const minutes = Math.round(hours * 60);
  const whole = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [whole ? `${whole} h` : "", rest ? `${rest} min` : ""].filter(Boolean).join(" ") || "0 h";
}
