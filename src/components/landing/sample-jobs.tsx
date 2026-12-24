"use client";

import Link from "next/link";
import { useState } from "react";
import { FiveOverlaps } from "@/components/compare/five-overlaps";
import { OverlapSwitch } from "@/components/shared/overlap-switch";
import type { RankedJob } from "@/lib/compare/rank";
import { orderKey } from "./order-key";

interface SampleJobsProps {
  /** Skills that can be switched on. */
  skills: readonly string[];
  /** The order of the jobs for every combination of switches. Worked out when the site is built, so this page stays light. */
  orders: Readonly<Record<string, RankedJob[]>>;
}

export function SampleJobs({ skills, orders }: SampleJobsProps) {
  const [on, setOn] = useState<ReadonlySet<string>>(new Set());

  function toggle(skill: string, learned: boolean) {
    const next = new Set(on);
    if (learned) next.add(skill);
    else next.delete(skill);
    setOn(next);
  }

  return (
    <>
      <div className="teaser-try">
        <p className="lead">What if Riya learns</p>
        {skills.map((skill) => (
          <OverlapSwitch key={skill} on={on.has(skill)} label={skill} name={`Count ${skill} as learned`} onChange={(learned) => toggle(skill, learned)} />
        ))}
      </div>
      <FiveOverlaps jobs={orders[orderKey(skills, on)]} heading="h3" />
      <Link href="/compare" className="button">
        Open the full comparison
      </Link>
    </>
  );
}
