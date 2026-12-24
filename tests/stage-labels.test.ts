import { describe, expect, it } from "vitest";
import { SAMPLE_ADVERTS, SAMPLE_RESUME } from "@/data/samples";
import { readAdvert } from "@/lib/advert/read-advert";
import { readPlainText } from "@/lib/documents/read-document";
import { readFacts } from "@/lib/match/facts";
import { compare, scoreOf } from "@/lib/match/score";
import { NO_CHANGE, type Change } from "@/lib/match/what-if";
import { compose } from "@/lib/overlap/compose";
import { allLabels, chooseLabels } from "@/lib/overlap/labels";
import { discsPose, toPair, type Box } from "@/lib/overlap/poses";

const facts = readFacts(readPlainText(SAMPLE_RESUME));
const comparisons = SAMPLE_ADVERTS.map((text) => compare(facts, readAdvert(text)));

const SCREENS: { name: string; box: Box; axis: number }[] = [
  { name: "desktop", box: { left: 425, top: 72, width: 943, height: 724 }, axis: 0 },
  { name: "laptop", box: { left: 348, top: 72, width: 773, height: 584 }, axis: 0 },
  { name: "phone", box: { left: 14, top: 58, width: 362, height: 564 }, axis: Math.PI / 2 },
  { name: "small phone", box: { left: 14, top: 58, width: 312, height: 420 }, axis: Math.PI / 2 },
];

/** The number as the stage draws it: as large as the lens allows. */
function numberIn(lensWidth: number, radius: number, narrow: boolean) {
  const [width, height] = [radius * (narrow ? 0.64 : 0.54) * 1.05, radius * (narrow ? 0.64 : 0.54) * 0.76];
  const scale = Math.min(1, narrow ? (lensWidth * 0.46) / height : (lensWidth * 0.89) / width);
  return { width: width * scale + 34, height: height * scale + 10 };
}

describe("labels in the discs", () => {
  it("have a free place on the screen, whatever the match and the screen", () => {
    const problems: string[] = [];
    for (const comparison of comparisons) {
      for (const { name, box, axis } of SCREENS) {
        const narrow = axis > 0;
        for (const learned of [0, 2, 5]) {
          const missing = comparison.items.filter((item) => item.finding.status === "missing").slice(0, learned);
          const change: Change = { ...NO_CHANGE, learned: new Set(missing.map((item) => item.requirement.id)) };
          const before = scoreOf(comparison).exact / 100;
          const after = scoreOf(comparison, change).exact / 100;
          const { shown } = chooseLabels(allLabels(comparison, NO_CHANGE), { radius: discsPose(box, axis, before, before).radius, fraction: before, narrow });
          const pair = toPair(discsPose(box, axis, after, after), axis);
          const number = numberIn(pair.lensWidth, pair.radius, narrow);
          const labels = allLabels(comparison, change)
            .filter((label) => shown.has(label.id))
            .map((label) => {
              const text = (narrow ? [13.5, 15, 18] : [16, 19, 25])[label.size];
              return { id: label.id, zone: label.zone, width: label.text.length * text * 0.54 + text * 1.24, height: text * 1.96 };
            });
          const sides = { left: box.left - 8, right: box.left + box.width + 8 };
          const places = compose(labels, pair, number, sides);
          for (const [index, label] of labels.entries()) {
            const say = (problem: string) => problems.push(`${label.id} on ${name} at ${Math.round(after * 100)}% ${problem}`);
            const place = places.get(label.id);
            if (!place) {
              say("has no place");
              continue;
            }
            const apart = (other: { x: number; y: number }, size: { width: number; height: number }, slack: number) =>
              Math.abs(place.x - other.x) >= (label.width + size.width) / 2 - slack || Math.abs(place.y - other.y) >= (label.height + size.height) / 2 - slack;
            if (label.zone === "both" && !apart(pair.lens, number, 1)) say("covers the number");
            if (place.x - label.width / 2 < sides.left - 1 || place.x + label.width / 2 > sides.right + 1) say("leaves the screen");
            for (const other of labels.slice(0, index)) if (!apart(places.get(other.id) ?? { x: -999, y: 0 }, other, 3)) say(`covers ${other.id}`);
          }
        }
      }
    }
    expect(problems).toEqual([]);
  });
});
