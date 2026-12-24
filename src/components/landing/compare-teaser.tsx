import { Edge } from "@/components/shared/edge";
import { SAMPLE_ADVERTS, SAMPLE_RESUME } from "@/data/samples";
import { rankJobs, type RankedJob } from "@/lib/compare/rank";
import { comparisonOf } from "@/lib/session/analyse";
import { orderKey } from "./order-key";
import { SampleJobs } from "./sample-jobs";

const SKILLS = ["TypeScript", "Docker", "Prototyping"] as const;

function allOrders(): Record<string, RankedJob[]> {
  const jobs = SAMPLE_ADVERTS.flatMap((text, index) => {
    const comparison = comparisonOf(SAMPLE_RESUME, text);
    return comparison ? [{ id: `sample-${index}`, comparison }] : [];
  });
  const orders: Record<string, RankedJob[]> = {};
  for (let mask = 0; mask < 2 ** SKILLS.length; mask++) {
    const on = new Set<string>(SKILLS.filter((_, index) => mask & (1 << index)));
    // Two gaps are all this page shows.
    orders[orderKey(SKILLS, on)] = rankJobs(jobs, on).map((job) => ({ ...job, gaps: job.gaps.slice(0, 2) }));
  }
  return orders;
}

/** One résumé and five adverts, worked out by the same code as everything else. */
export function CompareTeaser() {
  return (
    <section className="scene teaser" data-ink="wine" aria-labelledby="teaser-title">
      <Edge kind="rise" ink="wine" />
      <div className="scene-head">
        <h2 id="teaser-title" className="big">
          Five jobs, one evening
        </h2>
        <p className="lead">Which one deserves your time first? Add up to five adverts and Overlap puts them in order. These five are made up. The fifth has a good number, but it asks for a fee, so it comes last.</p>
      </div>
      <SampleJobs skills={SKILLS} orders={allOrders()} />
    </section>
  );
}
