/** How strongly the advert asks for something. */
export type Importance = "must" | "nice";

/** The part of the advert a line belongs to. */
export type AdvertSection = "top" | "must" | "nice" | "work" | "about" | "benefits" | "apply" | "legal";

export interface AdvertLine {
  text: string;
  section: AdvertSection;
  bullet: boolean;
}

export type IgnoreReason = "cookies" | "menu" | "button" | "counter" | "similar" | "site" | "repeat";

export interface IgnoredLine {
  text: string;
  reason: IgnoreReason;
}

export interface Requirement {
  id: string;
  /** Written the way the advert writes it. */
  label: string;
  /** A "phrase" is not in our list of skills. We found it by the way the sentence is written, so we are less sure. */
  kind: "skill" | "phrase";
  /** Any one of these is enough. Usually there is only one. */
  options: string[];
  /** True for "Tableau or a similar tool", where a related skill counts almost in full. */
  openEnded: boolean;
  importance: Importance;
  weight: number;
  mentions: number;
  /** The job title itself names it, so it is the heart of the job. */
  inTitle: boolean;
  /** The line of the advert that asks for it. */
  line: string;
  /** The spellings the advert uses. */
  written: string[];
}

export type Seniority = "intern" | "entry" | "junior" | "mid" | "senior" | "lead";

export interface YearsAsked {
  min: number;
  max: number | null;
  /** The words in the advert, for example "2-4 yrs". */
  text: string;
  line: string;
}

export type ConditionKind = "degree" | "certificate" | "batch" | "marks" | "language" | "shift" | "notice" | "licence" | "agreement";

export interface Condition {
  kind: ConditionKind;
  label: string;
  line: string;
  /** What to look for in the résumé. */
  wanted: string[];
  importance: Importance;
}

export type CheckId =
  | "payment"
  | "documents"
  | "personal-email"
  | "chat-only"
  | "no-company"
  | "pay"
  | "unpaid"
  | "guarantee"
  | "agreement"
  | "vague";

export interface AdvertCheck {
  id: CheckId;
  title: string;
  /** Why it is worth a check. */
  why: string;
  /** What the visitor can do about it. */
  action: string;
  /** The words in the advert, if there are any. */
  quote?: string;
  /** 3 means: do not go on before you have checked this. */
  weight: 1 | 2 | 3;
}

export interface Pay {
  text: string;
  /** Rough monthly amount in rupees, when it can be worked out. */
  monthlyRupees?: number;
}

export interface Advert {
  title?: string;
  company?: string;
  location?: string;
  workplace?: "remote" | "hybrid" | "office";
  seniority?: Seniority;
  years: YearsAsked | null;
  pay?: Pay;
  requirements: Requirement[];
  /** Personal qualities. Shown, never scored. */
  softSkills: string[];
  conditions: Condition[];
  lines: AdvertLine[];
  ignored: IgnoredLine[];
  checks: AdvertCheck[];
  /** English name of the language, or null for English. */
  otherLanguage: string | null;
  /** "thin" means the advert says so little that the number is only a rough idea. */
  detail: "good" | "thin" | "empty";
  wordCount: number;
  text: string;
}
