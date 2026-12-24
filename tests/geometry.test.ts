import { describe, expect, it } from "vitest";
import { distanceFor, lensHalfLength, lensPath, pairAround, pairFor, sharedFraction } from "@/lib/overlap/geometry";

/** Counts points on a fine grid, a slow but honest way to measure the area of the lens. */
function measure(fraction: number, axis: number): number {
  const pair = pairFor(fraction, { x: 0, y: 0 }, 1, axis);
  const step = 0.004;
  let shared = 0;
  let disc = 0;
  for (let x = -2.2; x <= 2.2; x += step) {
    for (let y = -2.2; y <= 2.2; y += step) {
      const inYou = (x - pair.you.x) ** 2 + (y - pair.you.y) ** 2 <= 1;
      const inJob = (x - pair.job.x) ** 2 + (y - pair.job.y) ** 2 <= 1;
      if (inYou) disc++;
      if (inYou && inJob) shared++;
    }
  }
  return shared / disc;
}

describe("the overlap", () => {
  it("knows the ends", () => {
    expect(sharedFraction(0)).toBe(1);
    expect(sharedFraction(2)).toBe(0);
    expect(distanceFor(0)).toBe(2);
    expect(distanceFor(1)).toBe(0);
    expect(distanceFor(-3)).toBe(2);
    expect(distanceFor(7)).toBe(0);
    expect(distanceFor(Number.NaN)).toBe(2);
  });

  it("finds the distance for every whole match", () => {
    for (let match = 1; match < 100; match++) {
      expect(sharedFraction(distanceFor(match / 100))).toBeCloseTo(match / 100, 9);
    }
  });

  it("moves closer as the match grows", () => {
    for (let match = 1; match <= 100; match++) expect(distanceFor(match / 100)).toBeLessThan(distanceFor((match - 1) / 100));
  });

  it.each([0.08, 0.25, 0.62, 0.85])("covers %d of each disc when it is measured on paper", (fraction) => {
    expect(measure(fraction, 0)).toBeCloseTo(fraction, 2);
    expect(measure(fraction, Math.PI / 2)).toBeCloseTo(fraction, 2);
  });
});

describe("the shapes", () => {
  it("puts the lens in the middle between the discs", () => {
    const pair = pairFor(0.5, { x: 300, y: 200 }, 100, 0);
    expect((pair.you.x + pair.job.x) / 2).toBeCloseTo(300);
    expect(pair.job.x - pair.you.x).toBeCloseTo(distanceFor(0.5) * 100);
    expect(pair.you.x + 100 - (pair.job.x - 100)).toBeCloseTo(pair.lensWidth);
  });

  it("finds the tips of the lens on both circles", () => {
    const pair = pairFor(0.4, { x: 0, y: 0 }, 1, 0);
    const reach = lensHalfLength(1, pair.lensWidth);
    expect(Math.hypot(pair.you.x, reach)).toBeCloseTo(1);
    expect(Math.hypot(pair.job.x, reach)).toBeCloseTo(1);
  });

  it("draws nothing when the discs do not meet and a full disc when they are the same", () => {
    expect(lensPath(pairFor(0, { x: 0, y: 0 }, 10, 0))).toBe("");
    expect(lensPath(pairAround({ x: 0, y: 0 }, 10, -4, 0))).toBe("");
    expect(lensPath(pairFor(1, { x: 0, y: 0 }, 10, 0))).toContain("a 10 10");
    expect(lensPath(pairFor(0.5, { x: 0, y: 0 }, 10, 0))).toMatch(/^M .* A 10 10 .* A 10 10 .* Z$/);
  });
});
