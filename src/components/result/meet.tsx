"use client";

import { use, useState } from "react";
import { Edge } from "@/components/shared/edge";
import { PlanBoard } from "@/components/plan/plan-board";
import { TaskList } from "@/components/plan/task-list";
import type { LearningList } from "@/data/learning/types";
import { findRewrites } from "@/lib/match/rewrite";
import { scoreOf } from "@/lib/match/score";
import { NO_CHANGE } from "@/lib/match/what-if";
import { matchAfter, readTasks } from "@/lib/plan/tasks";
import type { Match } from "@/lib/session/match";
import { Rewrites } from "./rewrites";

let learning: Promise<LearningList> | null = null;
/** Courses for 300 skills are only fetched when somebody looks at a plan. */
const loadLearning = () => (learning ??= import("@/data/learning").then((module) => module.LEARNING));

/** The orange part: what to do now. First the words, then the plan. */
export function Meet({ match, hours, onHours }: { match: Match; hours: number; onHours(hours: number): void }) {
  const { comparison } = match;
  const [out, setOut] = useState<ReadonlySet<string>>(new Set());
  // The plan is about what is really missing, so skills that are only switched on to try them stay in it.
  const change = { ...NO_CHANGE, ...(match.change.years === undefined ? {} : { years: match.change.years }) };
  const all = readTasks(comparison, use(loadLearning()), change);
  const tasks = all.filter((task) => !out.has(task.id));

  function plan(id: string, inPlan: boolean) {
    const next = new Set(out);
    if (inPlan) next.delete(id);
    else next.add(id);
    setOut(next);
  }

  return (
    <section id="meet" className="scene" data-ink="both" aria-labelledby="meet-title">
      <Edge kind="rise" />
      <div className="scene-head">
        <h2 id="meet-title" className="big">
          Where to meet
        </h2>
        <p className="lead">{all.length ? "First use their words for what you already do. Then learn what is missing, the quick wins first." : "There is nothing left to learn for this job. Send the application, and use the time to prepare for the interview."}</p>
      </div>
      <Rewrites rewrites={findRewrites(comparison)} />
      {tasks.length ? <PlanBoard jobTitle={comparison.advert.title ?? "this job"} now={scoreOf(comparison, change).total} tasks={tasks} after={matchAfter(tasks, comparison, change)} hours={hours} onHours={onHours} /> : null}
      {all.length ? <TaskList tasks={all} out={out} onPlan={plan} /> : null}
    </section>
  );
}
