"use client";

import { useState } from "react";
import { scoreOf } from "@/lib/match/score";
import { NO_CHANGE } from "@/lib/match/what-if";
import { adviceFor, summaryOf, verdictOf } from "@/lib/match/wording";
import { allLabels, chooseLabels } from "@/lib/overlap/labels";
import { discsPose } from "@/lib/overlap/poses";
import { readoutFor } from "@/lib/overlap/readout";
import type { Match } from "@/lib/session/match";
import type { DiscRoom } from "./stage";
import { StageLabel } from "./stage-label";
import { Sum } from "./sum";

interface MatchScreenProps {
  match: Match;
  /** The texts are our made-up sample. */
  sample: boolean;
  room: DiscRoom | null;
  onEdit(): void;
}

/** The first view of the result: the discs with everything inside them, the verdict and the sum. */
export function MatchScreen({ match, sample, room, onEdit }: MatchScreenProps) {
  const [looking, setLooking] = useState<string | null>(null);
  const { comparison, change, score } = match;
  const { advert } = comparison;
  const before = scoreOf(comparison);
  const verdict = verdictOf(comparison, change);
  const played = change.learned.size + change.dropped.size > 0;
  const gain = score.total - before.total;

  // The choice of labels follows the match without any "what if". Otherwise labels would come and go in the visitor's hand.
  const fraction = before.exact / 100;
  const shown = room ? chooseLabels(allLabels(comparison, NO_CHANGE), { radius: discsPose(room.box, room.axis, fraction, fraction).radius, fraction, narrow: room.axis > 0 }).shown : null;
  const labels = allLabels(comparison, change).filter((label) => shown?.has(label.id));
  const note = looking ? readoutFor(looking, comparison, change) : null;
  const canLearn = comparison.items.some((item) => item.finding.status === "missing" || item.finding.status === "close");

  return (
    <>
      <span className="stage-word" data-word="you" data-in="match" aria-hidden>
        You
      </span>
      <span className="stage-word" data-word="job" data-in="match" aria-hidden>
        Job
      </span>
      <div className="stage-number" data-number data-unknown={!score.known || undefined} aria-hidden>
        <span data-value>0</span>
        {gain ? (
          <span key={gain} className="stage-gain" data-gain>
            {gain > 0 ? `+${gain}` : `−${-gain}`}
          </span>
        ) : null}
      </div>
      <div className="stage-labels" data-labels role="group" aria-label="Skills in the two discs">
        {labels.map((label) => (
          <StageLabel key={label.id} label={label} onSet={match.set} onLook={setLooking} />
        ))}
      </div>
      <div className="job-name">
        <p className="job-title">{advert.title ?? "This job"}</p>
        <p className="job-place">{[advert.company, advert.location].filter(Boolean).join(", ") || "No company named"}</p>
        {sample ? <p className="job-sample">A made-up sample</p> : null}
        <button type="button" className="button" data-kind="quiet" onClick={onEdit}>
          {sample ? "Use your own" : "Change the texts"}
        </button>
      </div>
      <div className="words">
        <div className="verdict">
          <h1 key={verdict.title} className="verdict-title" data-long={verdict.title.length > 16 || undefined}>
            {verdict.title.split(" ").map((word, index) => (
              <span key={`${word}-${index}`} className="verdict-word">
                <span style={{ animationDelay: `${420 + index * 80}ms` }}>{word} </span>
              </span>
            ))}
          </h1>
          <p className="verdict-text">
            {verdict.text} <span className="verdict-advice">{adviceFor(verdict.id)}</span>
          </p>
          <p className="verdict-links">
            <a href={verdict.id === "check" ? "#check" : "#meet"} className="button">
              {verdict.id === "check" ? "Read what to check" : "What to do next"}
            </a>
            <a href="#bring" className="button" data-kind="quiet">
              See it as a list
            </a>
          </p>
        </div>
        <div className="strip">
          {score.known ? <Sum score={score} /> : null}
          <div className="readout">
            <p>
              {note ? (
                <>
                  <b>{note.title}.</b> {note.text}
                </>
              ) : canLearn ? (
                <>
                  <b>What if you learn it?</b> Drag a pink skill into the middle, or press it.
                </>
              ) : (
                <>
                  <b>Press a skill</b> to see the line that proves it.
                </>
              )}
            </p>
            {played ? (
              <button type="button" className="button" data-kind="quiet" onClick={match.reset}>
                Put it back
              </button>
            ) : null}
          </div>
        </div>
      </div>
      <p className="sr-only" role="status">
        {summaryOf(comparison, change)}
      </p>
    </>
  );
}
