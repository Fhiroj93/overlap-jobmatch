import { OverlapSwitch } from "@/components/shared/overlap-switch";
import type { Task } from "@/lib/plan/tasks";
import { joinWords, plural } from "@/lib/text/words";

interface TaskListProps {
  tasks: readonly Task[];
  /** Skills the visitor does not want to learn now. */
  out?: ReadonlySet<string>;
  onPlan?(id: string, inPlan: boolean): void;
}

function sayFirst(task: Task): string | null {
  const open = task.first.filter((item) => !item.known).map((item) => item.name);
  if (task.headStart) return `You know ${task.headStart}, so this takes less time.`;
  return open.length ? `Learn ${joinWords(open)} first.` : null;
}

/** What to build to prove each skill, and two free places to learn it. */
export function TaskList({ tasks, out, onPlan }: TaskListProps) {
  return (
    <ul className="tasks">
      {tasks.map((task) => {
        const inPlan = !out?.has(task.id);
        return (
          <li key={task.id} className="task" data-out={!inPlan || undefined}>
            <div className="task-head">
              <h3 className="task-name">{task.label}</h3>
              <p>
                About {plural(task.hours, "hour")}
                {Math.round(task.gain) ? `, ${plural(Math.round(task.gain), "point")}` : ""}
              </p>
              {onPlan ? <OverlapSwitch on={inPlan} label={inPlan ? "In the plan" : "Not now"} name={`Keep ${task.label} in the plan`} onChange={(on) => onPlan(task.id, on)} /> : null}
            </div>
            <div className="task-body">
              <p className="task-build">
                <b>Build this to prove it:</b> {task.build}
              </p>
              {sayFirst(task) ? <p>{sayFirst(task)}</p> : null}
              {task.checked ? null : <p>We have no course of our own choice for this one, so these are places to search.</p>}
              <ul className="task-links">
                {task.links.map(([title, url]) => (
                  <li key={url}>
                    <a href={url} target="_blank" rel="noreferrer">
                      {title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
