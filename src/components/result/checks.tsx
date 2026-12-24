import type { Advert } from "@/lib/advert/types";

/** Things in the advert that are worth a check. We give the reason and what to do, and we never say that a job is fake. */
export function Checks({ advert }: { advert: Advert }) {
  if (!advert.checks.length) {
    return (
      <div className="checks" id="check">
        <h3 className="mid">Nothing unusual in this advert</h3>
        <p className="lead">We look for fees, requests for bank details, free email addresses and other signs that people should check. Still, never pay to get a job.</p>
      </div>
    );
  }
  return (
    <div className="checks" id="check">
      <h3 className="mid">Check this first</h3>
      <ul>
        {advert.checks.map((check) => (
          <li key={check.id} className="check" data-weight={check.weight}>
            <div>
              <h4 className="check-title">{check.title}</h4>
              {check.quote ? <p className="check-quote">{check.quote}</p> : null}
            </div>
            <div className="check-why">
              <p>{check.why}</p>
              <p>
                <b>Do this:</b> {check.action}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
