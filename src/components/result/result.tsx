"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AiTools } from "@/components/ai/ai-tools";
import { HOURS } from "@/components/plan/hours-slider";
import { Edge } from "@/components/shared/edge";
import type { Match } from "@/lib/session/match";
import { Bring } from "./bring";
import { FloatingMatch } from "./floating-match";
import { Meet } from "./meet";
import { Talk } from "./talk";
import { Want } from "./want";

/** Everything below the discs: yellow is about you, pink is about the job, orange is what to do. */
export default function Result({ match }: { match: Match }) {
  // The calendar and the plan from the AI share the hours that the visitor has in a week.
  const [hours, setHours] = useState<number>(HOURS.start);

  // Somebody opened a link to one part. It did not exist yet when the browser looked for it.
  useEffect(() => {
    const part = window.location.hash.slice(1);
    if (part && part !== "match") document.getElementById(part)?.scrollIntoView();
  }, []);

  return (
    <>
      <Bring match={match} />
      <Want match={match} />
      <Meet match={match} hours={hours} onHours={setHours} />
      <section id="more" className="scene" data-ink="wine" aria-label="Before you apply">
        <Edge kind="sink" ink="both" />
        <Talk match={match} />
        <AiTools comparison={match.comparison} hours={hours} />
        <div className="onward">
          <h2 className="mid">Is another job a better start?</h2>
          <p className="lead">Put up to five adverts next to each other and see which one fits you best.</p>
          <Link href="/compare" className="button">
            Compare jobs
          </Link>
        </div>
      </section>
      <FloatingMatch match={match} />
    </>
  );
}
