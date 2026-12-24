"use client";

import { useState, type ReactNode } from "react";
import { CopyButton } from "@/components/shared/copy-button";
import { saveFile } from "@/lib/browser/save-file";
import { useToday } from "@/lib/browser/use-today";
import { toCalendar, toMarkdown, type PlanInfo } from "@/lib/plan/export";
import { hoursOf, makeSchedule, nextMonday } from "@/lib/plan/schedule";
import type { Task } from "@/lib/plan/tasks";
import { plural, slug } from "@/lib/text/words";
import { HoursSlider } from "./hours-slider";
import { WeekRow } from "./week-row";

interface PlanBoardProps {
  jobTitle: string;
  /** The match today. */
  now: number;
  tasks: readonly Task[];
  /** The match after the first task, after the first two, and so on. */
  after: readonly number[];
  /** How many hours the visitor has in a week. */
  hours: number;
  onHours(hours: number): void;
  children?: ReactNode;
}

/** The page from the server is made once for everybody, so it uses a Monday that nobody sees. */
const SOME_MONDAY = new Date(2026, 0, 5);
/** A phone shows this many weeks first. The rest is one press away. */
const FIRST_WEEKS = 8;
const longDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" });

/** The learning plan as a printed calendar. Pull the slider, and every week is laid out again. */
export function PlanBoard({ jobTitle, now, tasks, after, hours, onHours, children }: PlanBoardProps) {
  const [open, setOpen] = useState(false);
  const today = useToday();
  const weeks = makeSchedule(tasks, hours, nextMonday(today ?? SOME_MONDAY));
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const complete = weeks.at(-1)?.finished.length === tasks.length;
  const last = weeks.at(-1)?.days.findLast((day) => day.blocks.length)?.date;
  const longest = Math.max(2.4, ...weeks.flatMap((week) => week.days.map(hoursOf)));
  const matchAt = (finished: number) => (finished ? after[finished - 1] : now);
  const info: PlanInfo = { jobTitle, hoursPerWeek: hours, from: now, to: after.at(-1) ?? now };

  return (
    <div className="plan">
      <div className="plan-head">
        <p className="plan-weeks">
          <b key={weeks.length}>{complete ? weeks.length : `${weeks.length}+`}</b> <span>{weeks.length === 1 ? "week" : "weeks"}</span>
        </p>
        <div className="plan-pace">
          <HoursSlider hours={hours} onChange={onHours} />
          <p className="lead" role="status">
            {plural(hours, "hour")} a week takes you from {now} to about {info.to}
            {today && last && complete ? `, by ${longDate.format(last)}` : ""}. The hours are estimates for somebody who starts with each skill.
          </p>
        </div>
      </div>
      <div className="calendar" data-weeks={weeks.length <= 3 ? "few" : weeks.length <= 12 ? "some" : "many"} data-open={open || undefined}>
        <p className="calendar-legend">
          <span data-ink="job">Learn</span>
          <span data-ink="you">Build</span>
          <span data-ink="both">Both</span>
          <small>A larger disc is a longer day.</small>
        </p>
        <ol className="weeks">
          {weeks.map((week, index) => {
            const before = index ? weeks[index - 1].finished.length : 0;
            const done = week.finished.slice(before).flatMap((id) => byId.get(id) ?? []);
            return <WeekRow key={week.number} week={week} tasks={byId} dated={today !== null} done={done} match={matchAt(week.finished.length)} longest={longest} />;
          })}
        </ol>
        {weeks.length > FIRST_WEEKS && !open ? (
          <button type="button" className="button calendar-more" onClick={() => setOpen(true)}>
            Show all {weeks.length} weeks
          </button>
        ) : null}
      </div>
      <p className="plan-actions">
        <button type="button" className="button" onClick={() => saveFile(toCalendar(weeks, tasks, info, new Date()), `learning-plan-${slug(jobTitle)}.ics`, "text/calendar")}>
          Add it to my calendar
        </button>
        <CopyButton text={() => toMarkdown(weeks, tasks, info, (date) => longDate.format(date))}>Copy as Markdown</CopyButton>
        <button type="button" className="button" data-kind="quiet" onClick={() => window.print()}>
          Print the plan
        </button>
      </p>
      {children}
    </div>
  );
}
