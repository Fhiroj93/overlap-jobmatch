import { describe, expect, it } from "vitest";
import { LEARNING } from "@/data/learning";
import { SAMPLE_ADVERTS, SAMPLE_RESUME } from "@/data/samples";
import { readAdvert } from "@/lib/advert/read-advert";
import { readPlainText } from "@/lib/documents/read-document";
import { readFacts } from "@/lib/match/facts";
import { compare, scoreOf } from "@/lib/match/score";
import { NO_CHANGE } from "@/lib/match/what-if";
import { foldLine, toCalendar, toMarkdown } from "@/lib/plan/export";
import { addDays, hoursOf, makeSchedule, nextMonday, sayHours, weekPattern } from "@/lib/plan/schedule";
import { readTasks } from "@/lib/plan/tasks";
import { skillNamed } from "@/lib/resume/skills";

const comparison = compare(readFacts(readPlainText(SAMPLE_RESUME)), readAdvert(SAMPLE_ADVERTS[0]));
const tasks = readTasks(comparison, LEARNING);
const start = new Date(2026, 11, 28);

describe("learning data", () => {
  const entries = Object.entries(LEARNING);

  it("covers at least 120 skills", () => {
    expect(entries.length).toBeGreaterThanOrEqual(120);
  });

  it.each(entries)("%s is complete", (name, [hours, first, build, ...links]) => {
    expect(skillNamed(name)?.name).toBe(name);
    expect(hours).toBeGreaterThanOrEqual(2);
    expect(hours).toBeLessThanOrEqual(80);
    for (const needed of first) {
      expect(skillNamed(needed)?.name).toBe(needed);
      expect(needed).not.toBe(name);
    }
    expect(build).toMatch(/[.?)]$/);
    expect(links.length).toBeGreaterThanOrEqual(2);
    expect(new Set(links.map(([, url]) => url)).size).toBe(links.length);
    for (const [title, url] of links) {
      expect(title.length).toBeGreaterThan(3);
      expect(new URL(url).protocol).toBe("https:");
    }
  });

  it("has no circle in what to learn first", () => {
    const visit = (name: string, path: string[]): void => {
      expect(path, path.join(" > ")).not.toContain(name);
      for (const needed of LEARNING[name]?.[1] ?? []) visit(needed, [...path, name]);
    };
    for (const [name] of entries) visit(name, []);
  });
});

describe("what to learn", () => {
  it("leaves out what comes for free with something else", () => {
    const labels = tasks.map((task) => task.label);
    expect(labels).toContain("Jest");
    expect(labels).not.toContain("Unit testing");
  });

  it("starts with many points for few hours", () => {
    expect(tasks[0].label).toBe("Jest");
    expect(tasks.every((task) => task.hours >= 2 && task.links.length >= 2)).toBe(true);
  });

  it("takes less time when you know something close", () => {
    const facts = readFacts(readPlainText("Dev\nExperience\nWeb Developer, Teal Foods\nJan 2024 - Dec 2024\n• Built the shop in Vue"));
    const [task] = readTasks(compare(facts, readAdvert("Frontend Developer\nRequirements\n- React\n- 1 year of experience")), LEARNING);
    expect(task).toMatchObject({ label: "React", headStart: "Vue", hours: 24 });
  });

  it("puts the basics first", () => {
    const facts = readFacts(readPlainText("Dev\nSkills\nHTML"));
    const order = readTasks(compare(facts, readAdvert("DevOps Engineer\nRequirements\n- Kubernetes\n- Docker\n- Linux\n- 1 year of experience")), LEARNING).map((task) => task.label);
    expect(order.indexOf("Linux")).toBeLessThan(order.indexOf("Docker"));
    expect(order.indexOf("Docker")).toBeLessThan(order.indexOf("Kubernetes"));
  });

  it("offers a search when a skill is not in the data", () => {
    const facts = readFacts(readPlainText("Dev\nSkills\nHTML"));
    const [task] = readTasks(compare(facts, readAdvert("Beekeeper\nRequirements\n- Experience with queen rearing\n- 2 years of experience")), LEARNING);
    expect(task.checked).toBe(false);
    expect(task.links[0][1]).toContain("queen%20rearing");
  });

  it("is empty when nothing is missing", () => {
    expect(readTasks(comparison, LEARNING, { ...NO_CHANGE, learned: new Set(comparison.items.map((item) => item.requirement.id)) })).toEqual([]);
  });
});

describe("the calendar", () => {
  it("starts on a Monday", () => {
    for (let day = 0; day < 7; day++) expect(nextMonday(new Date(2026, 11, 24 + day)).getDay()).toBe(1);
    expect(nextMonday(new Date(2026, 11, 28))).toEqual(new Date(2026, 11, 28));
    expect(addDays(new Date(2026, 11, 31), 1)).toEqual(new Date(2027, 0, 1));
  });

  it.each([2, 5, 8, 14, 21, 30])("gives %d hours a week exactly", (hours) => {
    const pattern = weekPattern(hours);
    expect(pattern.reduce((sum, value) => sum + value, 0)).toBeCloseTo(hours);
    expect(Math.max(...pattern)).toBeLessThanOrEqual(5);
  });

  it.each([2, 8, 30])("uses all the hours at %d a week, in order, and finishes everything", (hoursPerWeek) => {
    const weeks = makeSchedule(tasks, hoursPerWeek, start, 400);
    const total = weeks.flatMap((week) => week.days).reduce((sum, day) => sum + hoursOf(day), 0);
    expect(total).toBeCloseTo(tasks.reduce((sum, task) => sum + task.hours, 0));
    expect(weeks.at(-1)?.finished).toEqual(tasks.map((task) => task.id));
    const order = weeks.flatMap((week) => week.days.flatMap((day) => day.blocks.map((block) => block.taskId)));
    expect([...new Set(order)]).toEqual(tasks.map((task) => task.id));
  });

  it("gets shorter with more hours and stops at the limit", () => {
    expect(makeSchedule(tasks, 20, start).length).toBeLessThan(makeSchedule(tasks, 5, start).length);
    expect(makeSchedule(tasks, 2, start, 6)).toHaveLength(6);
    expect(makeSchedule([], 8, start)).toEqual([]);
  });

  it("raises the match week by week", () => {
    const totals = makeSchedule(tasks, 8, start).map((week) => scoreOf(comparison, { ...NO_CHANGE, learned: new Set(week.finished) }).total);
    for (let i = 1; i < totals.length; i++) expect(totals[i]).toBeGreaterThanOrEqual(totals[i - 1]);
    expect(totals.at(-1)).toBeGreaterThan(85);
  });

  it("says hours the way people do", () => {
    expect([0.25, 1, 1.5, 2.75].map(sayHours)).toEqual(["15 min", "1 h", "1 h 30 min", "2 h 45 min"]);
  });
});

describe("exports", () => {
  const info = { jobTitle: "Frontend; Developer, Pune", hoursPerWeek: 8, from: 67, to: 91 };
  const weeks = makeSchedule(tasks, 8, start);
  const calendar = toCalendar(weeks, tasks, info, new Date(Date.UTC(2026, 11, 24, 10, 0, 0)));

  it("writes a calendar file that follows the rules", () => {
    const lines = calendar.split("\r\n");
    expect(lines[0]).toBe("BEGIN:VCALENDAR");
    expect(lines.at(-2)).toBe("END:VCALENDAR");
    expect(calendar.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    for (const line of lines) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(calendar).toContain("DTSTAMP:20261224T100000Z");
    expect(calendar.match(/BEGIN:VEVENT/g)?.length).toBe(weeks.flatMap((week) => week.days).filter((day) => day.blocks.length).length);
    const ids = calendar.match(/UID:.*/g) ?? [];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("protects commas, semicolons and letters of more than one byte", () => {
    const unfolded = calendar.replace(/\r\n /g, "");
    expect(unfolded).toContain("X-WR-CALNAME:Learning plan: Frontend\\; Developer\\, Pune");
    const folded = foldLine(`SUMMARY:${"é₹".repeat(60)}`);
    expect(folded.split("\r\n ").join("")).toBe(`SUMMARY:${"é₹".repeat(60)}`);
  });

  it("ends every session on the same day", () => {
    const long = toCalendar(makeSchedule(tasks, 30, start), tasks, info, new Date());
    const starts = [...long.matchAll(/DTSTART:(\d{8})/g)].map((match) => match[1]);
    const ends = [...long.matchAll(/DTEND:(\d{8})/g)].map((match) => match[1]);
    expect(ends).toEqual(starts);
  });

  it("writes Markdown with every link", () => {
    const markdown = toMarkdown(weeks, tasks, info, (date) => date.toDateString());
    expect(markdown).toContain("# Learning plan: Frontend; Developer, Pune");
    for (const task of tasks) for (const [, url] of task.links) expect(markdown).toContain(url);
    expect(markdown.match(/- \[ \] \*\*Week/g)).toHaveLength(weeks.length);
  });
});
