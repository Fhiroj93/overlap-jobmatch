"use client";

import { sayAsked, sayYears } from "@/lib/match/experience";
import { experienceSentence, gapAdvice } from "@/lib/match/wording";
import type { Match } from "@/lib/session/match";
import { joinWords } from "@/lib/text/words";

/** Years on one line: yours in yellow, theirs in pink, and orange where the two meet. */
export function Experience({ match }: { match: Match }) {
  const { comparison, change } = match;
  const { advert, experience } = comparison;
  const advice = gapAdvice(comparison, change);
  if (!advert.years || !advice) return <p className="soft lead">The advert does not say how many years they want, so experience is not part of your number.</p>;

  const { min, max } = advert.years;
  const have = change.years ?? experience.years ?? 0;
  const end = Math.max(2, Math.ceil(Math.max((max ?? min * 1.7) + 0.4, have + 0.4)));
  const [from, to] = [min, max ?? end];
  const share = (years: number) => `${((Math.min(years, end) / end) * 100).toFixed(2)}%`;
  const width = (a: number, b: number) => `${((Math.max(0, Math.min(b, end) - a) / end) * 100).toFixed(2)}%`;

  return (
    <div className="years">
      <div className="years-text">
        <h3 className="mid">{advice.title}</h3>
        <p className="lead">
          {experienceSentence(comparison, change)} {advice.text}
        </p>
        {advice.search.length ? (
          <p>
            Also search for <b>{joinWords(advice.search, "or")}</b>.
          </p>
        ) : null}
      </div>
      <div className="years-chart">
        <p className="years-legend">
          <b data-ink="you">You: {sayYears(have)}</b>
          <b data-ink="job">They ask: {sayAsked(advert)}</b>
        </p>
        <div className="years-bars">
          <span className="years-job" style={{ left: share(from), width: width(from, to) }} data-open={max === null || undefined} />
          <span className="years-you" style={{ width: share(have) }} />
          <span className="years-both" style={{ left: share(from), width: width(from, Math.min(have, to)) }} />
          <label className="years-slide">
            <span className="sr-only">Your years of work</span>
            <input type="range" min={0} max={end} step={1 / 12} value={have} aria-valuetext={sayYears(have)} onChange={(event) => match.setYears(Number(event.target.value))} />
          </label>
        </div>
        <p className="years-scale" aria-hidden>
          {Array.from({ length: end + 1 }, (_, year) => (
            <span key={year} style={{ left: share(year) }}>
              {year}
            </span>
          ))}
        </p>
        <p className="years-note">
          {change.years === undefined ? (
            "Did we read your dates wrong? Pull the yellow bar to the right length."
          ) : (
            <button type="button" className="button" data-kind="quiet" onClick={() => match.setYears(undefined)}>
              Back to the dates in the résumé
            </button>
          )}
        </p>
      </div>
    </div>
  );
}
