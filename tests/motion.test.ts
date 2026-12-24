import { describe, expect, it } from "vitest";
import { LabelPhysics, zoneAt, type Body, type Zone } from "@/lib/motion/label-physics";
import { SoftEdge } from "@/lib/motion/soft-edge";
import { Spring } from "@/lib/motion/spring";
import { compose, type SizedLabel } from "@/lib/overlap/compose";
import { pairFor, type Pair } from "@/lib/overlap/geometry";
import { blendPose, discsPose, floodPose, halvesPose, toPair } from "@/lib/overlap/poses";

const desktop = pairFor(0.67, { x: 700, y: 440 }, 367, 0);
const phone = pairFor(0.67, { x: 195, y: 290 }, 172, Math.PI / 2);

const labels = (zone: Zone, widths: number[], height = 36): SizedLabel[] => widths.map((width, index) => ({ id: `${zone}-${index}`, zone, width, height }));
const crowd = [...labels("both", [140, 90, 107, 76, 170, 122, 74]), ...labels("job", [144, 60, 122, 174, 82, 97, 76]), ...labels("you", [50, 72, 110, 36, 60, 62, 64])];
const small = crowd.map((label) => ({ ...label, width: label.width * 0.72, height: 28 }));

const inside = (x: number, y: number, centre: { x: number; y: number }, radius: number) => Math.hypot(x - centre.x, y - centre.y) <= radius + 0.5;

function check(list: SizedLabel[], pair: Pair, number: { width: number; height: number }) {
  const places = compose(list, pair, number);
  expect(places.size).toBe(list.length);
  const boxes = list.map((label) => ({ ...label, ...(places.get(label.id) as { x: number; y: number }) }));
  for (const box of boxes) expect(zoneAt(box.x, box.y, pair), box.id).toBe(box.zone);
  for (const [index, a] of boxes.entries()) {
    for (const b of boxes.slice(index + 1)) {
      const apart = Math.abs(a.x - b.x) >= (a.width + b.width) / 2 - 1 || Math.abs(a.y - b.y) >= (a.height + b.height) / 2 - 1;
      expect(apart, `${a.id} and ${b.id}`).toBe(true);
    }
  }
  return boxes;
}

describe("the composition of labels", () => {
  it("gives every label its own place in the right zone on a desktop", () => {
    const boxes = check(crowd, desktop, { width: 210, height: 150 });
    for (const box of boxes.filter((item) => item.zone === "both")) {
      for (const side of [-1, 1]) {
        expect(inside(box.x + (side * box.width) / 2, box.y, desktop.you, desktop.radius)).toBe(true);
        expect(inside(box.x + (side * box.width) / 2, box.y, desktop.job, desktop.radius)).toBe(true);
      }
      expect(Math.abs(box.x - desktop.lens.x) >= (box.width + 210) / 2 - 1 || Math.abs(box.y - desktop.lens.y) >= (box.height + 150) / 2 - 1).toBe(true);
    }
  });

  it("works when the discs stand one above the other", () => {
    check(small.filter((label) => Number(label.id.split("-")[1]) < 5), phone, { width: 110, height: 80 });
  });

  it("uses the space above and below the number", () => {
    const boxes = check(crowd, desktop, { width: 210, height: 150 }).filter((box) => box.zone === "both");
    expect(boxes.filter((box) => box.y < desktop.lens.y - 40).length).toBeGreaterThan(1);
    expect(boxes.filter((box) => box.y > desktop.lens.y + 40).length).toBeGreaterThan(1);
  });

  it("still finds places in a very thin crescent and in a very thin lens", () => {
    for (const match of [0.04, 0.97]) {
      const pair = pairFor(match, { x: 700, y: 440 }, 367, 0);
      const places = compose(crowd, pair, { width: 60, height: 60 });
      expect(places.size).toBeGreaterThanOrEqual(match > 0.5 ? 21 : 14);
      for (const { x, y } of places.values()) expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
    }
  });
});

describe("the physics of labels", () => {
  const body = (id: string, zone: Zone, x: number, y: number): Body => ({ id, zone, x, y, vx: 0, vy: 0, reach: 40, radius: 18, held: false, calm: false, phase: 0.3, anchor: null });
  const run = (physics: LabelPhysics, pair: Pair, seconds: number) => {
    for (let time = 0; time < seconds; time += 1 / 60) physics.step({ pair, number: { x: pair.lens.x, y: pair.lens.y, reach: 60, radius: 70 } }, 1 / 60, time * 1000);
  };

  it("pushes labels apart", () => {
    const physics = new LabelPhysics();
    physics.bodies = [body("a", "both", 700, 250), body("b", "both", 702, 250)];
    run(physics, desktop, 2);
    const [a, b] = physics.bodies;
    expect(Math.abs(a.x - b.x) > 79 || Math.abs(a.y - b.y) > 35).toBe(true);
  });

  it("brings a label into its zone and keeps it there, even after a hard throw", () => {
    const physics = new LabelPhysics();
    physics.bodies = [body("a", "job", 300, 440), body("b", "you", 1000, 440), { ...body("c", "both", 700, 250), vx: 1400, vy: -900 }];
    run(physics, desktop, 4);
    for (const item of physics.bodies) expect(zoneAt(item.x, item.y, desktop)).toBe(item.zone);
  });

  it("never moves a label that somebody holds", () => {
    const physics = new LabelPhysics();
    physics.bodies = [{ ...body("a", "job", 700, 250), held: true }, body("b", "both", 710, 252)];
    run(physics, desktop, 1);
    expect(physics.bodies[0]).toMatchObject({ x: 700, y: 250 });
  });

  it("survives a picture without time in it", () => {
    const physics = new LabelPhysics();
    physics.bodies = [{ ...body("a", "both", 1000, 440), vx: 300 }];
    physics.step({ pair: desktop, number: { x: 700, y: 440, reach: 60, radius: 70 } }, 0, 0);
    run(physics, desktop, 0.1);
    expect(Number.isFinite(physics.bodies[0].x) && Number.isFinite(physics.bodies[0].vx)).toBe(true);
  });

  it("stays calm when it is left alone", () => {
    const physics = new LabelPhysics();
    physics.bodies = [body("a", "both", 700, 200), body("b", "job", 1010, 300), body("c", "you", 400, 500)];
    run(physics, desktop, 5);
    for (const item of physics.bodies) expect(Math.hypot(item.vx, item.vy)).toBeLessThan(40);
  });
});

describe("the soft edge", () => {
  it("keeps the area of the disc while it swings", () => {
    const edge = new SoftEdge();
    for (let hit = 0; hit < 30; hit++) edge.hit(hit, 12);
    let worst = 0;
    for (let step = 0; step < 60; step++) {
      edge.step(1 / 60);
      let area = 0;
      for (let index = 0; index < 720; index++) area += (380 + edge.at((index / 720) * Math.PI * 2)) ** 2;
      worst = Math.max(worst, Math.abs(area / 720 / 380 ** 2 - 1));
    }
    expect(worst).toBeLessThan(0.002);
  });

  it("comes to rest", () => {
    const edge = new SoftEdge();
    edge.hit(1, 12);
    let steps = 0;
    while (edge.step(1 / 60) && steps < 600) steps++;
    expect(steps).toBeLessThan(400);
    expect(edge.isCalm).toBe(true);
  });
});

describe("springs and camera", () => {
  it("a spring arrives at its target, also when frames are slow", () => {
    for (const frame of [1 / 120, 1 / 60, 1 / 12]) {
      const spring = new Spring(0, 60, 11);
      spring.target = 1;
      for (let time = 0; time < 3; time += frame) spring.step(frame);
      expect(spring.value).toBeCloseTo(1, 2);
    }
  });

  it("covers the whole screen when it is close to one disc", () => {
    for (const [width, height, axis] of [[1440, 900, 0], [1920, 1080, 0], [390, 844, Math.PI / 2], [340, 660, Math.PI / 2], [820, 1180, 0]]) {
      const { you, job, radius } = toPair(floodPose({ width, height }, axis, "you"), axis);
      for (const [x, y] of [[0, 0], [width, 0], [0, height], [width, height]]) {
        expect(inside(x, y, you, radius), `${width}x${height} at ${x},${y}`).toBe(true);
        expect(inside(x, y, job, radius)).toBe(false);
      }
    }
  });

  it("covers the whole screen with two halves", () => {
    for (const [width, height, axis] of [[1440, 900, 0], [390, 844, Math.PI / 2], [2560, 1300, 0]]) {
      const { you, job, radius } = toPair(halvesPose({ width, height }, { x: width / 2, y: height / 2 }, axis, 0, 0), axis);
      for (const [x, y] of [[0, 0], [width, 0], [0, height], [width, height], [width / 2, 0], [width / 2, height]]) {
        expect(inside(x, y, you, radius) || inside(x, y, job, radius), `${width}x${height} at ${x},${y}`).toBe(true);
      }
    }
  });

  it("fits two whole discs into their box", () => {
    const box = { left: 400, top: 70, width: 950, height: 740 };
    for (const match of [0.15, 0.5, 0.9]) {
      const { you, job, radius } = toPair(discsPose(box, 0, match, match), 0);
      expect(you.x - radius).toBeGreaterThanOrEqual(399.5);
      expect(job.x + radius).toBeLessThanOrEqual(1350.5);
      expect(radius * 2).toBeLessThanOrEqual(740.5);
    }
  });

  it("mixes two views", () => {
    const a = { lens: { x: 0, y: 0 }, radius: 100, lensWidth: 0, glow: 0 };
    const b = { lens: { x: 100, y: 0 }, radius: 10000, lensWidth: 50, glow: 1 };
    expect(blendPose(a, b, 0.5).radius).toBeCloseTo(1000);
    expect(blendPose(a, b, 0)).toBe(a);
  });
});
