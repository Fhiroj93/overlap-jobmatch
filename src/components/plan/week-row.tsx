import type { CSSProperties } from "react";
import { MiniOverlap } from "@/components/shell/mini-overlap";
import { hoursOf, sayHours, type Day, type Week } from "@/lib/plan/schedule";
import type { Task } from "@/lib/plan/tasks";

interface WeekRowProps {
  week: Week;
  tasks: ReadonlyMap<string, Task>;
  /** False on the page from the server, which does not know what day it is. */
  dated: boolean;
  /** Skills that are finished in this week. */
  done: Task[];
  /** The match at the end of this week. */
  match: number;
  /** Hours of the longest day in the plan. It fills its square. */
  longest: number;
}

const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

/** The area of a disc is the time of that day. Pink is learning, yellow is building, and a day with both is overprinted. */
function DayDisc({ day, dated, longest }: { day: Day; dated: boolean; longest: number }) {
  const hours = hoursOf(day);
  const kinds = new Set(day.blocks.map((block) => block.kind));
  const size = Math.sqrt(hours / longest);
  return (
    <li className="day" data-kind={kinds.size > 1 ? "both" : [...kinds][0]} style={{ "--size": size.toFixed(3) } as CSSProperties}>
      {hours ? kinds.size > 1 ? <MiniOverlap fraction={0.34} className="day-pair" /> : <span className="day-disc" /> : null}
      {dated ? <span className="day-date">{day.date.getDate()}</span> : null}
    </li>
  );
}

function sayWeek(week: Week, tasks: ReadonlyMap<string, Task>): string {
  const totals = new Map<string, number>();
  for (const block of week.days.flatMap((day) => day.blocks)) {
    const name = `${block.kind === "learn" ? "Learn" : "Build with"} ${tasks.get(block.taskId)?.label ?? ""}`;
    totals.set(name, (totals.get(name) ?? 0) + block.hours);
  }
  return [...totals].map(([name, hours]) => `${name}, ${sayHours(hours)}`).join(". ");
}

export function WeekRow({ week, tasks, dated, done, match, longest }: WeekRowProps) {
  return (
    <li className="week">
      <p className="week-name">
        <b>Week {week.number}</b>
        {dated ? <span>{shortDate.format(week.start)}</span> : null}
      </p>
      <ol className="week-days" aria-hidden>
        {week.days.map((day, index) => (
          <DayDisc key={index} day={day} dated={dated} longest={longest} />
        ))}
      </ol>
      <p className="week-what">{sayWeek(week, tasks)}</p>
      {done.length ? (
        <p className="week-done">
          <MiniOverlap fraction={match / 100} className="week-phase" />
          <span>
            {done.map((task) => task.label).join(" and ")} done, match <b>{match}</b>
          </span>
        </p>
      ) : null}
    </li>
  );
}
