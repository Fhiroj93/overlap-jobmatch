import { BACKEND } from "./backend";
import { BUSINESS } from "./business";
import { CARE_TEACHING_AND_ENGINEERING } from "./care-teaching-engineering";
import { CLOUD } from "./cloud";
import { DATA } from "./data";
import { DESIGN_AND_MARKETING } from "./design-marketing";
import type { LearningList } from "./types";
import { WEB } from "./web";

export type { Learning, Resource } from "./types";

/** Everything we know about learning a skill. Loaded only when a plan is shown. */
export const LEARNING: LearningList = {
  ...WEB,
  ...BACKEND,
  ...DATA,
  ...CLOUD,
  ...DESIGN_AND_MARKETING,
  ...BUSINESS,
  ...CARE_TEACHING_AND_ENGINEERING,
};
