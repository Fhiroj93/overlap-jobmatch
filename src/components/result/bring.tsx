import { CopyButton } from "@/components/shared/copy-button";
import { Marked } from "@/components/shared/marked";
import { OverlapSwitch } from "@/components/shared/overlap-switch";
import { PLACE_CREDIT } from "@/lib/match/evidence";
import { lineToShow } from "@/lib/match/rewrite";
import type { Item } from "@/lib/match/what-if";
import type { Match } from "@/lib/session/match";
import { joinWords, plural } from "@/lib/text/words";
import { Blanks } from "./blanks";

const NOUN: Record<string, string> = { certificate: "A certificate", education: "A course", summary: "Your summary", skills: "Your skills list", other: "This line" };

/** A skill used at work or in a project counts in full. For everything else we say how much it counts, and why. */
function howMuch(item: Item): string | null {
  const place = item.finding.proof?.place;
  const share = place ? PLACE_CREDIT[place] : 1;
  return place && share < 1 ? `${NOUN[place] ?? "This line"} counts ${Math.round(share * 100)}%. Work or a project counts in full.` : null;
}

function Proof({ item, match }: { item: Item; match: Match }) {
  const { requirement, finding } = item;
  const counted = !match.change.dropped.has(requirement.id);
  const note = howMuch(item);
  return (
    <li className="proof" data-out={!counted || undefined}>
      <h3 className="proof-name">{requirement.label}</h3>
      <div className="proof-body">
        <p className="proof-line">{finding.proof ? <Marked text={finding.proof.text} words={finding.proof.words} /> : null}</p>
        <p className="proof-where">
          {finding.proof?.where}
          {note ? `. ${note}` : ""}
        </p>
      </div>
      <OverlapSwitch on={counted} label={counted ? "Counts" : "Left out"} name={`Count ${requirement.label}`} onChange={(on) => match.set(requirement.id, on)} />
    </li>
  );
}

/** The yellow part: everything the visitor already has, with the line that proves it. */
export function Bring({ match }: { match: Match }) {
  const { items, extras } = match.comparison;
  const sorted = [...items].sort((a, b) => b.requirement.weight - a.requirement.weight);
  const shown = sorted.filter((item) => item.finding.status === "shown");
  const named = sorted.filter((item) => item.finding.status === "named");
  const found = shown.length + named.length;

  return (
    <section id="bring" className="scene" data-ink="you" aria-labelledby="bring-title">
      <div className="scene-head">
        <h2 id="bring-title" className="big">
          What you bring
        </h2>
        <p className="lead">
          {items.length ? (found ? `They ask for ${plural(items.length, "thing")}. Your résumé already has ${found === items.length ? "all of them" : found}. Here is the line that proves each one.` : `They ask for ${plural(items.length, "thing")}, and we found none of them in your résumé. If you have done one of them, write it down in their words.`) : "The advert names no skills, so there is nothing to compare yet."}
        </p>
      </div>
      {shown.length ? (
        <ul className="proofs">
          {shown.map((item) => (
            <Proof key={item.requirement.id} item={item} match={match} />
          ))}
        </ul>
      ) : null}
      {named.length ? (
        <div className="named">
          <h3 className="mid">Named, but not shown</h3>
          <p className="lead">A word in a list counts 60%. One line about what you did with it counts in full. Start from these, and fill the gaps with facts.</p>
          <ul>
            {named.map((item) => (
              <li key={item.requirement.id}>
                <p className="sheet">
                  <Blanks text={lineToShow(item.requirement.label)} />
                </p>
                <CopyButton text={lineToShow(item.requirement.label)}>Copy the line</CopyButton>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {extras.length ? (
        <div className="extras">
          <p className="extras-words">{joinWords(extras.slice(0, 14))}</p>
          <p className="lead">You have {extras.length === 1 ? "this" : "these"} too, and they did not ask. Keep what helps to tell your story. Cut the rest if you need the room.</p>
        </div>
      ) : null}
    </section>
  );
}
