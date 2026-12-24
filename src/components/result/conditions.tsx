import type { ConditionResult } from "@/lib/match/conditions";
import type { Comparison } from "@/lib/match/score";

const ANSWER: Record<ConditionResult["status"], string> = { met: "Yes", ask: "Check", missing: "No" };

/** Degree, languages, place and the rest: short answers, and what to do when we cannot tell. */
export function Conditions({ comparison }: { comparison: Comparison }) {
  const { advert, conditions, place } = comparison;
  if (!conditions.length && !place && !advert.pay) return null;
  return (
    <div className="conditions">
      <h3 className="mid">Other conditions</h3>
      <dl>
        {conditions.map(({ condition, status, note }) => (
          <div key={condition.label + condition.line} className="condition">
            <dt>
              <span className="condition-answer" data-status={status}>
                {ANSWER[status]}
              </span>
              {condition.label}
            </dt>
            <dd>{note}</dd>
          </div>
        ))}
        {place ? (
          <div className="condition">
            <dt>
              <span className="condition-answer" data-status="info">
                Place
              </span>
              {advert.location ?? (advert.workplace === "remote" ? "Remote" : "")}
            </dt>
            <dd>{place} This does not change your number.</dd>
          </div>
        ) : null}
        {advert.pay ? (
          <div className="condition">
            <dt>
              <span className="condition-answer" data-status="info">
                Pay
              </span>
              {advert.pay.text}
            </dt>
            <dd>{advert.pay.monthlyRupees ? `About ₹${advert.pay.monthlyRupees.toLocaleString("en-IN")} a month before tax. Compare it with two similar jobs.` : "Compare it with two similar jobs in the same city."}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}
