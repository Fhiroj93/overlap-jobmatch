import { clamp, mix, mixLog } from "@/lib/motion/spring";
import { distanceFor, pairAround, type Pair, type Point } from "./geometry";

export interface Size {
  width: number;
  height: number;
}

export interface Box extends Size {
  left: number;
  top: number;
}

/**
 * How the camera looks at the two discs. Everything on the page is the same picture from another distance:
 * very close they are two halves of the screen, further away they are two discs, and close to one of them it fills the page.
 */
export interface Pose {
  lens: Point;
  radius: number;
  lensWidth: number;
  /** 1 is full ink. In the dark theme large areas use a deep version of the ink, so that the page stays dark. */
  glow: number;
}

export const toPair = (pose: Pose, axis: number): Pair => pairAround(pose.lens, pose.radius, pose.lensWidth, axis);

/** Close up: two halves with the lens as a band between them. The band gets wider while the texts already have more in common. */
export function halvesPose({ width, height }: Size, seam: Point, axis: number, live: number, lean: number): Pose {
  const flat = Math.cos(axis) > 0.5;
  const along = flat ? width : height;
  const across = flat ? height : width;
  // The same numbers are in editor.css, where they draw the picture until the script runs.
  const lensWidth = flat ? clamp(along * mix(0.115, 0.155, live), 118, 340) : mix(84, 104, live);
  const radius = across * (flat ? 2.604 : 3.25);
  const shift = lean * along * (flat ? 0.045 : 0.02);
  return { lens: flat ? { x: seam.x + shift, y: seam.y } : { x: seam.x, y: seam.y + shift }, radius, lensWidth, glow: 0 };
}

/** Further away: two whole discs inside a box, sharing exactly the given fraction. */
export function discsPose(box: Box, axis: number, fraction: number, sizedFor: number): Pose {
  const flat = Math.cos(axis) > 0.5;
  const [along, across] = flat ? [box.width, box.height] : [box.height, box.width];
  const radius = Math.max(40, Math.min(along / (2 + distanceFor(clamp(sizedFor, 0.12, 1))), across / 2));
  return {
    lens: { x: box.left + box.width / 2, y: box.top + box.height / 2 },
    radius,
    lensWidth: (2 - distanceFor(fraction)) * radius,
    glow: 1,
  };
}

/** Close to one disc: its ink fills the whole page and the lens has left on the far side. */
export function floodPose({ width, height }: Size, axis: number, side: "you" | "job"): Pose {
  const flat = Math.cos(axis) > 0.5;
  const [along, across] = flat ? [width, height] : [height, width];
  const sign = side === "you" ? 1 : -1;
  const radius = Math.max(along, across) * 1.15;
  const lensWidth = (across * across) / (4 * radius) + 60;
  const away = along / 2 + lensWidth / 2 + 30;
  return {
    lens: flat ? { x: width / 2 + sign * away, y: height / 2 } : { x: width / 2, y: height / 2 + sign * away },
    radius,
    lensWidth,
    glow: 0,
  };
}

export function blendPose(a: Pose, b: Pose, share: number): Pose {
  if (share <= 0) return a;
  if (share >= 1) return b;
  return {
    lens: { x: mix(a.lens.x, b.lens.x, share), y: mix(a.lens.y, b.lens.y, share) },
    radius: mixLog(a.radius, b.radius, share),
    lensWidth: mix(a.lensWidth, b.lensWidth, share),
    glow: mix(a.glow, b.glow, share),
  };
}
