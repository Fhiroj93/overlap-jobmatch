import { gainOf, type Comparison } from "@/lib/match/score";
import { afterChange, type Change } from "@/lib/match/what-if";
import { plural } from "@/lib/text/words";

export interface Readout {
  title: string;
  text: string;
}

const cut = (text: string, limit = 96) => (text.length > limit ? `${text.slice(0, limit).replace(/\s+\S*$/, "")}…` : text);

/** One short note about a label: where it comes from and what it would change. */
export function readoutFor(id: string, comparison: Comparison, change: Change): Readout | null {
  if (id.startsWith("extra:")) return { title: id.slice(6), text: "You have this, but the advert does not ask for it." };
  const item = comparison.items.find((one) => one.requirement.id === id);
  if (!item) return null;
  const { requirement, finding } = item;
  const title = requirement.label;
  const state = afterChange(comparison.items, change).get(id)?.state;
  if (state === "learned") return { title, text: "You put this in to try it out. Press it again to take it out." };
  if (state === "covered") return { title, text: "This comes along with the skill you put in." };
  if (change.dropped.has(id)) return { title, text: "You took this out. Press it again to put it back." };
  if (state === "shared") {
    return finding.status === "named"
      ? { title, text: "You name it, but no line shows you using it. Shown skills count more." }
      : { title, text: `Your proof: “${cut(finding.proof?.text ?? "")}”` };
  }
  const gain = Math.round(gainOf(comparison, item, change));
  const worth = gain ? ` Learn it and you gain ${plural(gain, "point")}.` : "";
  return { title, text: finding.via ? `You have ${finding.via.skill}, and ${finding.via.reason}.${worth}` : `They write: “${cut(requirement.line, 70)}”${worth}` };
}
