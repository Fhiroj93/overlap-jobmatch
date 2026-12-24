"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { MiniOverlap } from "@/components/shell/mini-overlap";
import type { RankedJob } from "@/lib/compare/rank";
import { Swap } from "@/lib/motion/swap";
import { joinWords } from "@/lib/text/words";

/** Lets everything inside with a data-move name travel to its new place after each render. */
export function useSwap<T extends HTMLElement>() {
  const root = useRef<T>(null);
  const swap = useRef<Swap | null>(null);
  useLayoutEffect(() => {
    if (!root.current) return;
    swap.current ??= new Swap(root.current);
    swap.current.play();
  });
  return root;
}

interface FiveOverlapsProps {
  jobs: readonly RankedJob[];
  /** The level of the job titles, so that the headings of the page stay in order. */
  heading: "h2" | "h3";
  /** The way to open one job. */
  action?(job: RankedJob): ReactNode;
}

/** Up to five jobs as phases of the same eclipse, the best one first. */
export function FiveOverlaps({ jobs, heading: Heading, action }: FiveOverlapsProps) {
  const root = useSwap<HTMLOListElement>();
  return (
    <ol className="phases" ref={root} data-count={jobs.length}>
      {jobs.map((job, index) => (
        <li key={job.id} className="phase" data-move={job.id} data-best={(index === 0 && !job.serious) || undefined}>
          <div className="phase-picture">
            <MiniOverlap fraction={job.fraction} className="phase-discs" />
            <b key={job.total} className="phase-number">
              {job.total}
            </b>
          </div>
          <div className="phase-text">
            <Heading className="phase-title">{job.title}</Heading>
            <p className="phase-company">{job.company}</p>
            <p className="phase-verdict" data-serious={job.serious || undefined}>
              {job.verdict}
            </p>
            <p className="phase-gaps">{job.gaps.length ? `Learn first: ${joinWords(job.gaps.slice(0, 2))}` : "Nothing is missing"}</p>
            {action?.(job)}
          </div>
        </li>
      ))}
    </ol>
  );
}
