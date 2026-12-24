"use client";

import { splitJobs } from "@/lib/advert/kind";
import { adviseJob, adviseResume } from "@/lib/session/advise";
import { advertOf, factsOf } from "@/lib/session/analyse";
import { actions, MAX_JOBS, type Session } from "@/lib/session/store";
import { advertFound, Found, resumeFound } from "./found";
import { GoButton, type GoStep } from "./go-button";
import { JobTabs } from "./job-tabs";
import { Paper } from "./paper";

interface EditorProps {
  session: Session;
  /** A slightly older copy of the texts, so that reading them never slows down typing. */
  read: Session;
  leaving: boolean;
  onGo(step: GoStep): void;
  onFocusSide(side: "you" | "job" | null): void;
}

export function stepOf(session: Session): GoStep {
  const filled = session.jobs.filter((job) => job.text.trim()).length;
  if (!session.resume.trim()) return filled ? "need-resume" : "sample";
  return filled > 1 ? "compare" : filled ? "match" : "need-job";
}

export function Editor({ session, read, leaving, onGo, onFocusSide }: EditorProps) {
  const job = session.jobs.find((item) => item.id === session.active) ?? session.jobs[0];
  const readJob = read.jobs.find((item) => item.id === session.active)?.text ?? "";
  const [facts, advert] = [factsOf(read.resume), advertOf(readJob)];
  const step = stepOf(session);
  const filled = session.jobs.filter((item) => item.text.trim());

  function advise(kind: "swap" | "split") {
    if (kind === "swap") return actions.swap();
    const parts = splitJobs(job.text);
    actions.replaceJob(job.id, parts);
  }

  return (
    <div className="editor" data-editor data-leaving={leaving || undefined} inert={leaving}>
      <Paper
        side="you"
        label="Your résumé"
        placeholder="Paste your résumé here, or drop a PDF, Word or text file."
        text={session.resume}
        fileName={session.resumeFile}
        advice={adviseResume(read.resume, facts, readJob)}
        found={(id) => (facts ? <Found id={id} {...resumeFound(facts)} /> : <p id={id} className="found-empty">We look for skills, jobs, projects and dates.</p>)}
        onText={actions.setResume}
        onAdvice={advise}
        onFocusSide={onFocusSide}
      >
        <div className="editor-line">
          <h1>See where you and the job meet.</h1>
          <p>What fits, what is missing, and what to learn first.</p>
        </div>
      </Paper>
      <div className="seam" data-seam>
        <span className="seam-print" aria-hidden />
        <GoButton step={step} jobs={filled.length} onPress={() => onGo(step)} />
      </div>
      <Paper
        side="job"
        label={session.jobs.length > 1 ? `Job advert ${session.jobs.indexOf(job) + 1}` : "The job advert"}
        placeholder="Paste the whole advert here. Menus and cookie texts are no problem, we take them out."
        text={job.text}
        advice={adviseJob(readJob, advert, read.resume, MAX_JOBS - filled.length)}
        found={(id) => (advert ? <Found id={id} {...advertFound(advert)} /> : <p id={id} className="found-empty">We look for must-haves, extras and years.</p>)}
        tabs={<JobTabs jobs={session.jobs} active={job.id} names={session.jobs.map((item) => (item.text.trim() ? (advertOf(item.text)?.title ?? "No title") : undefined))} />}
        onText={(text) => actions.setJob(job.id, text)}
        onAdvice={advise}
        onFocusSide={onFocusSide}
      >
        <p className="editor-line">
          <b>It stays with you.</b> Nothing you paste leaves this browser. No account, no cost.
        </p>
      </Paper>
    </div>
  );
}
