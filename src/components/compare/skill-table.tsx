"use client";

import { useState } from "react";
import { OverlapSwitch } from "@/components/shared/overlap-switch";
import type { CellState, RankedJob, SkillRow } from "@/lib/compare/rank";
import { useSwap } from "./five-overlaps";

const SAY: Record<CellState, string> = { in: "you have it", close: "you have something close", missing: "missing" };
const FIRST_ROWS = 10;

interface SkillTableProps {
  jobs: readonly RankedJob[];
  rows: readonly SkillRow[];
  learned: ReadonlySet<string>;
  onLearn(name: string, on: boolean): void;
}

/** One skill, five jobs. Learning something once moves every job that asks for it. */
export function SkillTable({ jobs, rows, learned, onLearn }: SkillTableProps) {
  const [all, setAll] = useState(false);
  const root = useSwap<HTMLTableElement>();
  return (
    <div className="skills">
      <table ref={root} className="skills-table">
        <caption className="sr-only">What each job asks for, and what you have</caption>
        <thead>
          <tr>
            <th scope="col">Skill</th>
            {jobs.map((job, index) => (
              <th key={job.id} scope="col" data-move={`head:${job.id}`}>
                <b>{index + 1}</b>
                <span>{job.title}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(all ? rows : rows.slice(0, FIRST_ROWS)).map((row) => (
            <tr key={row.name}>
              <th scope="row">
                {row.open ? <OverlapSwitch on={learned.has(row.name)} label={row.name} name={`Count ${row.name} as learned`} onChange={(on) => onLearn(row.name, on)} /> : <span className="skills-have">{row.name}</span>}
              </th>
              {jobs.map((job) => {
                const cell = row.cells[job.id];
                return (
                  <td key={job.id} data-move={`${row.name}:${job.id}`}>
                    <span className="dot" data-state={cell?.state} data-must={cell?.must || undefined} aria-hidden />
                    <span className="sr-only">{cell ? `${SAY[cell.state]}${cell.must ? "" : ", nice to have"}` : "not asked"}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="skills-legend">
        <span>
          <span className="dot" data-state="in" data-must /> you have it
        </span>
        <span>
          <span className="dot" data-state="close" data-must /> something close
        </span>
        <span>
          <span className="dot" data-state="missing" data-must /> missing
        </span>
        <span>
          <span className="dot" data-state="missing" /> small: nice to have
        </span>
      </p>
      {rows.length > FIRST_ROWS ? (
        <button type="button" className="button" onClick={() => setAll(!all)}>
          {all ? "Show fewer skills" : `Show all ${rows.length} skills`}
        </button>
      ) : null}
    </div>
  );
}
