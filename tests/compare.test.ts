import { describe, expect, it } from "vitest";
import { SAMPLE_ADVERTS, SAMPLE_RESUME } from "@/data/samples";
import { LEARNING } from "@/data/learning";
import { rankJobs, skillRows, type JobToCompare } from "@/lib/compare/rank";
import { scoreOf } from "@/lib/match/score";
import { matchAfter, readTasks } from "@/lib/plan/tasks";
import { comparisonOf } from "@/lib/session/analyse";
import { matchOf } from "@/lib/session/match";
import { EMPTY, readSaved } from "@/lib/session/store";
import { splitMarks } from "@/lib/text/mark";

const jobs = SAMPLE_ADVERTS.flatMap((text, index): JobToCompare[] => {
  const comparison = comparisonOf(SAMPLE_RESUME, text);
  return comparison ? [{ id: `job-${index}`, comparison }] : [];
});

describe("comparing jobs", () => {
  it("puts the best match first, and a job with a serious check last even when its number is the highest", () => {
    const ranked = rankJobs(jobs);
    expect(ranked.map((job) => job.id)).toEqual(["job-1", "job-0", "job-2", "job-3", "job-4"]);
    expect(ranked[4].serious).toBe(true);
    expect(ranked[4].total).toBeGreaterThan(ranked[0].total);
  });

  it("counts a learned skill in every job that asks for it, and in no other", () => {
    const [before, after] = [rankJobs(jobs), rankJobs(jobs, new Set(["TypeScript"]))];
    const total = (list: typeof before, id: string) => list.find((job) => job.id === id)?.total ?? 0;
    expect(total(after, "job-0")).toBeGreaterThan(total(before, "job-0"));
    expect(total(after, "job-3")).toBeGreaterThanOrEqual(total(before, "job-3"));
    expect(total(after, "job-1")).toBe(total(before, "job-1"));
  });

  it("makes one row per skill, and the order stays the same when a switch is pressed", () => {
    const rows = skillRows(jobs);
    expect(new Set(rows.map((row) => row.name)).size).toBe(rows.length);
    expect(rows.find((row) => row.name === "React")?.asked).toBe(4);
    expect(skillRows(jobs, new Set(["TypeScript"])).map((row) => row.name)).toEqual(rows.map((row) => row.name));
    expect(skillRows(jobs, new Set(["TypeScript"])).find((row) => row.name === "TypeScript")?.cells["job-0"]?.state).toBe("in");
  });
});

describe("the match after each step of the plan", () => {
  it("only goes up, and ends where learning everything ends", () => {
    const [{ comparison }] = jobs;
    const tasks = readTasks(comparison, LEARNING);
    const after = matchAfter(tasks, comparison);
    expect(after).toHaveLength(tasks.length);
    expect(after[0]).toBeGreaterThanOrEqual(scoreOf(comparison).total);
    expect(after).toEqual([...after].sort((a, b) => a - b));
  });
});

describe("the session", () => {
  it("does not trust what was saved", () => {
    for (const bad of [null, "", "{", "[]", '{"resume":1,"jobs":[]}', '{"resume":"a","jobs":[{"id":3}]}']) expect(readSaved(bad)).toBeNull();
    const saved = readSaved(JSON.stringify({ resume: "a", jobs: [{ id: "x", text: "b" }], active: "gone", changes: { x: { learned: ["r"], dropped: [] }, y: {} } }));
    expect(saved?.active).toBe("x");
    expect(Object.keys(saved?.changes ?? {})).toEqual(["x"]);
  });

  it("has no match while one of the texts is empty", () => {
    expect(matchOf(EMPTY, EMPTY.active)).toBeNull();
  });
});

describe("marking words in a line", () => {
  it("keeps the whole line and marks every spelling", () => {
    const pieces = splitMarks("Built it in React and react (C++)", ["React", "C++"]);
    expect(pieces.map((piece) => piece.text).join("")).toBe("Built it in React and react (C++)");
    expect(pieces.filter((piece) => piece.marked).map((piece) => piece.text)).toEqual(["React", "react", "C++"]);
    expect(splitMarks("Nothing here", [])).toEqual([{ text: "Nothing here", marked: false }]);
  });
});
