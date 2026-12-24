import { Fragment } from "react";
import { PART_NAMES, type Score } from "@/lib/match/score";

/** The number, written out as the sum it is. It counts along while labels are dragged. */
export function Sum({ score }: { score: Score }) {
  return (
    <dl className="sum" aria-label="How the number is made">
      {score.parts.map((part, index) => (
        <Fragment key={part.id}>
          <div className="sum-part">
            <dt>{PART_NAMES[part.id]}</dt>
            <dd>
              {index ? <span className="sum-sign">+</span> : null}
              <b key={part.points}>{part.points}</b>
              <small>of {part.max}</small>
            </dd>
          </div>
        </Fragment>
      ))}
      {score.heldBack > 0 ? (
        <div className="sum-part">
          <dt>Held back: too few years</dt>
          <dd>
            <span className="sum-sign">−</span>
            <b key={score.heldBack}>{score.heldBack}</b>
          </dd>
        </div>
      ) : null}
      <div className="sum-part sum-total">
        <dt>Your match</dt>
        <dd>
          <span className="sum-sign">=</span>
          <b key={score.total}>{score.total}</b>
        </dd>
      </div>
    </dl>
  );
}
