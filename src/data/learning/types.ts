/** The title of a page and its address. */
export type Resource = readonly [title: string, url: string];

/**
 * One skill to learn, on one line, so that adding a skill is a one-line pull request.
 *
 * hours    until you can use it in a small project and talk about it. An estimate for a beginner in this skill.
 * first    what you should know before you start. Leave it empty when there is nothing.
 * build    a small thing that proves it. It should fit into a weekend or two.
 * links    two free places to learn it. Official documentation first, then a well-known free course.
 *
 * Run `node scripts/check-links.mjs` before you open a pull request. It visits every address.
 */
export type Learning = readonly [hours: number, first: readonly string[], build: string, ...links: Resource[]];

export type LearningList = Record<string, Learning>;
