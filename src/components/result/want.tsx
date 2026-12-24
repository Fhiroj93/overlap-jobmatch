import { Edge } from "@/components/shared/edge";
import { Marked } from "@/components/shared/marked";
import { OverlapSwitch } from "@/components/shared/overlap-switch";
import { gainOf } from "@/lib/match/score";
import { afterChange, isIn, type Item } from "@/lib/match/what-if";
import type { Match } from "@/lib/session/match";
import { joinWords, plural } from "@/lib/text/words";
import { Checks } from "./checks";
import { Conditions } from "./conditions";
import { Experience } from "./experience";
import { Ignored } from "./ignored";

const sayGain = (points: number) => (Math.round(points) ? `+${Math.round(points)}` : "+<1");

function Gap({ item, gain, match }: { item: Item; gain: number; match: Match }) {
  const { requirement, finding } = item;
  const { change, comparison } = match;
  const state = afterChange(comparison.items, change).get(requirement.id)?.state ?? "missing";
  const learned = change.learned.has(requirement.id);
  return (
    <li className="gap" data-in={isIn(state) || undefined}>
      <p className="gap-points">
        {sayGain(gain)}
        <span className="sr-only"> points</span>
      </p>
      <div className="gap-body">
        <h3 className="gap-name">{requirement.label}</h3>
        <p className="gap-line">
          <span className="gap-from">{requirement.importance === "must" ? "They need it: " : "They would like it: "}</span>
          <Marked text={requirement.line} words={[...requirement.written, requirement.label]} ink="job" />
        </p>
        {finding.via ? (
          <p className="gap-near">
            You have <b>{finding.via.skill}</b>, and {finding.via.reason}. So part of it already counts.
          </p>
        ) : null}
        {state === "covered" ? <p className="gap-near">This one comes along with what you switched on.</p> : null}
      </div>
      <OverlapSwitch on={learned} label={learned ? "Counted" : "What if I learn it?"} name={`Count ${requirement.label} as learned`} onChange={(on) => match.set(requirement.id, on)} />
    </li>
  );
}

/** The pink part: what the job asks for that is not there yet, and everything else in the advert worth knowing. */
export function Want({ match }: { match: Match }) {
  const { comparison } = match;
  const { advert, items } = comparison;
  const gaps = items
    .filter((item) => item.finding.status === "missing" || item.finding.status === "close")
    .map((item) => ({ item, gain: gainOf(comparison, item) }))
    .sort((a, b) => b.gain - a.gain);
  const serious = advert.checks.some((check) => check.weight === 3);
  const checks = <Checks advert={advert} />;

  return (
    <section id="want" className="scene" data-ink="job" aria-labelledby="want-title">
      <Edge kind="cross" />
      <div className="scene-head">
        <h2 id="want-title" className="big">
          What they want
        </h2>
        <p className="lead">
          {gaps.length
            ? `${gaps.length === 1 ? "One thing is" : `${plural(gaps.length, "thing")} are`} not in your résumé yet. The number in front is how many points each one adds. Switch one on and watch your match move.`
            : items.length
              ? "Nothing is missing. Every skill they ask for is in your résumé."
              : "The advert names no skills that we can compare."}
        </p>
      </div>
      {serious ? checks : null}
      {gaps.length ? (
        <ul className="gaps">
          {gaps.map(({ item, gain }) => (
            <Gap key={item.requirement.id} item={item} gain={gain} match={match} />
          ))}
        </ul>
      ) : null}
      <Experience match={match} />
      <Conditions comparison={comparison} />
      {advert.softSkills.length ? (
        <p className="soft lead">
          They also want <b>{joinWords(advert.softSkills)}</b>. A computer cannot measure that, so we do not score it. Have a short story ready for each.
        </p>
      ) : null}
      {serious ? null : checks}
      <Ignored lines={advert.ignored} />
    </section>
  );
}
