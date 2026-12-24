"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SAMPLE_ADVERTS, SAMPLE_RESUME } from "@/data/samples";
import { rankJobs, skillRows, type JobToCompare, type RankedJob } from "@/lib/compare/rank";
import { comparisonOf } from "@/lib/session/analyse";
import { actions, current, MAX_JOBS, type Session } from "@/lib/session/store";
import { useSession } from "@/lib/session/use-session";
import { joinWords, plural } from "@/lib/text/words";
import { FiveOverlaps } from "./five-overlaps";
import { SkillTable } from "./skill-table";

const sampleJobs = SAMPLE_ADVERTS.map((text, index) => ({ id: `sample-${index}`, text }));

/** Your own jobs when there are at least two. Until then the page shows what it does with our sample. */
function jobsFrom(session: Session): { jobs: JobToCompare[]; own: boolean } {
  const read = (resume: string, list: readonly { id: string; text: string }[]) =>
    list.flatMap(({ id, text }) => {
      const comparison = comparisonOf(resume, text);
      return comparison ? [{ id, comparison }] : [];
    });
  const jobs = read(session.resume, session.jobs);
  return jobs.length > 1 ? { jobs, own: true } : { jobs: read(SAMPLE_RESUME, sampleJobs), own: false };
}

function reason(best: RankedJob, second: RankedJob | undefined, learned: ReadonlySet<string>): string {
  const lead = second && !second.serious ? `, ${plural(best.total - second.total, "point")} ahead of the next one` : "";
  const start = learned.size ? `If you learn ${joinWords([...learned])}, it` : "It";
  return `${start} matches ${best.total} out of 100${lead}. ${best.gaps.length ? `The most useful thing to learn for it is ${best.gaps[0]}.` : "Nothing is missing for it."}`;
}

export function CompareBoard() {
  const session = useSession();
  const router = useRouter();
  const [learned, setLearned] = useState<ReadonlySet<string>>(new Set());
  const { jobs, own } = jobsFrom(session);
  const ranked = rankJobs(jobs, learned);
  const [best, second] = ranked;
  const made = !own || session.sample;

  function learn(name: string, on: boolean) {
    const next = new Set(learned);
    if (on) next.add(name);
    else next.delete(name);
    setLearned(next);
  }

  function open(job: RankedJob) {
    if (own) actions.open(job.id);
    else {
      actions.load(SAMPLE_RESUME, [...SAMPLE_ADVERTS]);
      actions.open(current().jobs[sampleJobs.findIndex((one) => one.id === job.id)].id);
    }
    router.push("/#match");
  }

  function add() {
    if (own) actions.addEmptyJob();
    else actions.clear();
    router.push("/");
  }

  return (
    <>
      <div className="compare-head">
        <h1 className="big" aria-live="polite">
          {best.serious ? "Check them all first" : <>Start with {best.company === "No company named" ? best.title : best.company}</>}
        </h1>
        <div className="compare-why">
          {made ? (
            <p>
              <b>This is a sample.</b> Riya and these five adverts are made up.
            </p>
          ) : null}
          <p className="lead">{best.serious ? "Each of these adverts has a point that you should check before you send anything." : reason(best, second, learned)}</p>
          {made || jobs.length < MAX_JOBS ? (
            <button type="button" className="button" onClick={add}>
              {made ? "Compare your own jobs" : "Add another job"}
            </button>
          ) : null}
        </div>
      </div>
      <FiveOverlaps
        jobs={ranked}
        heading="h2"
        action={(job) => (
          <button type="button" className="button" data-kind="quiet" onClick={() => open(job)} aria-label={`Open it: ${job.title}, ${job.company}`}>
            Open it
          </button>
        )}
      />
      <div className="compare-skills">
        <div>
          <h2 className="mid">One skill, {plural(ranked.length, "job")}</h2>
          <p className="lead">Switch on what you could learn next. Every job that asks for it moves, and the order can change.</p>
        </div>
        <SkillTable jobs={ranked} rows={skillRows(jobs, learned)} learned={learned} onLearn={learn} />
      </div>
    </>
  );
}
