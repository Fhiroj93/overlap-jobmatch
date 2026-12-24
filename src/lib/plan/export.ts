import { sayHours, type Week } from "./schedule";
import type { Task } from "./tasks";

export interface PlanInfo {
  jobTitle: string;
  hoursPerWeek: number;
  /** The match today and after the whole plan. */
  from: number;
  to: number;
}

const two = (value: number) => String(value).padStart(2, "0");
const day = (date: Date) => `${date.getFullYear()}${two(date.getMonth() + 1)}${two(date.getDate())}`;
const encoder = new TextEncoder();

/** Commas, semicolons and line breaks have a meaning in calendar files. */
function escapeText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** A line may hold 75 bytes, not letters. The rest continues on the next line after a space. */
export function foldLine(line: string): string {
  const parts: string[] = [];
  let current = "";
  let size = 0;
  for (const letter of line) {
    const bytes = encoder.encode(letter).length;
    if (size + bytes > (parts.length ? 74 : 75)) {
      parts.push(current);
      current = "";
      size = 0;
    }
    current += letter;
    size += bytes;
  }
  return [...parts, current].join("\r\n ");
}

/** An evening session at seven, in the time zone of whoever opens the file. Times without a zone are called "floating". */
function sessionTime(date: Date, hours: number, startHour: number): [string, string] {
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), startHour, Math.round(hours * 60));
  return [`${day(date)}T${two(startHour)}0000`, `${day(end)}T${two(end.getHours())}${two(end.getMinutes())}00`];
}

export function toCalendar(weeks: readonly Week[], tasks: readonly Task[], info: PlanInfo, now: Date, startHour = 19): string {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const events = weeks.flatMap((week) =>
    week.days
      .filter((item) => item.blocks.length)
      .map((item) => {
        const hours = item.blocks.reduce((sum, block) => sum + block.hours, 0);
        // Long weekend sessions start in the morning, so that they do not run past midnight.
        const [start, end] = sessionTime(item.date, hours, hours > 4 ? 10 : startHour);
        const names = [...new Set(item.blocks.map((block) => `${block.kind === "learn" ? "Learn" : "Build with"} ${byId.get(block.taskId)?.label ?? ""}`))];
        const details = [...new Set(item.blocks.map((block) => block.taskId))].flatMap((id) => {
          const task = byId.get(id);
          return task ? [`Build: ${task.build}`, ...task.links.map(([title, url]) => `${title}: ${url}`)] : [];
        });
        return [
          "BEGIN:VEVENT",
          `UID:${day(item.date)}-${item.blocks[0].taskId}@overlap`,
          `DTSTAMP:${stamp}`,
          `DTSTART:${start}`,
          `DTEND:${end}`,
          `SUMMARY:${escapeText(names.join(", then "))}`,
          `DESCRIPTION:${escapeText(details.join("\n"))}`,
          "END:VEVENT",
        ];
      }),
  );
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Overlap//Learning plan//EN",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${escapeText(`Learning plan: ${info.jobTitle}`)}`,
    ...events.flat(),
    "END:VCALENDAR",
  ]
    .map(foldLine)
    .join("\r\n")
    .concat("\r\n");
}

export function toMarkdown(weeks: readonly Week[], tasks: readonly Task[], info: PlanInfo, sayDate: (date: Date) => string): string {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const lines = [
    `# Learning plan: ${info.jobTitle}`,
    "",
    `${info.hoursPerWeek} hours a week, ${weeks.length} ${weeks.length === 1 ? "week" : "weeks"}. Your match goes from about ${info.from} to about ${info.to}. The hours are estimates.`,
    "",
    "## Weeks",
    "",
  ];
  for (const week of weeks) {
    const totals = new Map<string, number>();
    for (const block of week.days.flatMap((item) => item.blocks)) {
      const key = `${block.kind === "learn" ? "Learn" : "Build with"} ${byId.get(block.taskId)?.label ?? ""}`;
      totals.set(key, (totals.get(key) ?? 0) + block.hours);
    }
    lines.push(`- [ ] **Week ${week.number}**, from ${sayDate(week.start)}: ${[...totals].map(([name, hours]) => `${name} (${sayHours(hours)})`).join(", ")}`);
  }
  lines.push("", "## Skills", "");
  for (const task of tasks) {
    lines.push(`### ${task.label}, about ${task.hours} hours`, "", `They ask: “${task.line}”`, "", `Build: ${task.build}`, "", ...task.links.map(([title, url]) => `- [${title}](${url})`), "");
  }
  return `${lines.join("\n").trimEnd()}\n`;
}
