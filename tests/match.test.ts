import { describe, expect, it } from "vitest";
import { BOTH_WAYS, PROVES } from "@/data/related-skills";
import { SAMPLE_ADVERTS, SAMPLE_RESUME } from "@/data/samples";
import { readAdvert } from "@/lib/advert/read-advert";
import { readPlainText } from "@/lib/documents/read-document";
import { readFacts } from "@/lib/match/facts";
import { findRewrites } from "@/lib/match/rewrite";
import { compare, gainOf, scoreOf } from "@/lib/match/score";
import { afterChange, NO_CHANGE, type Change } from "@/lib/match/what-if";
import { countMust, easierTitles, experienceSentence, gapAdvice, verdictOf } from "@/lib/match/wording";
import { skillNamed } from "@/lib/resume/skills";
import * as adverts from "./fixtures/adverts";
import * as resumes from "./fixtures/resumes";

const match = (resume: string, advert: string) => compare(readFacts(readPlainText(resume)), readAdvert(advert));
const change = (part: Partial<Change>): Change => ({ ...NO_CHANGE, ...part });

/** What an honest career adviser would say about each pair. */
const PAIRS: [keyof typeof resumes, keyof typeof adverts, number, number, string][] = [
  ["analystFresher", "dataAnalyst", 75, 92, "strong"],
  ["analystFresher", "dataAnalystMessy", 75, 92, "strong"],
  ["icuNurse", "staffNurse", 80, 95, "strong"],
  ["accountant", "accountantRole", 80, 95, "strong"],
  ["mathsTeacher", "mathsTgt", 80, 98, "strong"],
  ["mechanicalEngineer", "designEngineer", 80, 97, "strong"],
  ["supportAssociate", "customerSuccess", 70, 90, "strong"],
  ["cseFresher", "webInternship", 70, 90, "strong"],
  ["cseFresher", "corporateJava", 70, 88, "strong"],
  ["javaDeveloper", "seniorBackend", 55, 70, "worth"],
  ["supportAssociate", "salesFresher", 55, 72, "worth"],
  ["javaDeveloper", "dotnetDeveloper", 40, 54, "stretch"],
  ["marketer", "performanceMarketing", 30, 48, "stretch"],
  ["cseFresher", "tooShort", 40, 54, "stretch"],
  ["analystFresher", "oneParagraph", 20, 40, "not-yet"],
  ["cseFresher", "seniorBackend", 10, 32, "not-yet"],
  ["icuNurse", "seniorBackend", 0, 15, "not-yet"],
  ["marketer", "customerSuccess", 5, 30, "not-yet"],
  ["cseFresher", "scamDataEntry", 0, 50, "check"],
];

describe("a match that people agree with", () => {
  it.each(PAIRS)("%s and %s", (resume, advert, low, high, verdict) => {
    const comparison = match(resumes[resume], adverts[advert]);
    const { total } = scoreOf(comparison);
    expect(total).toBeGreaterThanOrEqual(low);
    expect(total).toBeLessThanOrEqual(high);
    expect(verdictOf(comparison).id).toBe(verdict);
  });

  it("does not change when the advert was pasted with the page around it", () => {
    const clean = scoreOf(match(resumes.analystFresher, adverts.dataAnalyst)).total;
    const messy = scoreOf(match(resumes.analystFresher, adverts.dataAnalystMessy)).total;
    expect(Math.abs(clean - messy)).toBeLessThanOrEqual(2);
  });
});

describe("proof", () => {
  const all = PAIRS.map(([resume, advert]) => ({ name: `${resume}/${advert}`, resume: resumes[resume], advert: adverts[advert], comparison: match(resumes[resume], adverts[advert]) }));

  it("shows a real line of the résumé for everything that counts", () => {
    for (const { name, resume, comparison } of all) {
      const squeezed = resume.replace(/\s+/g, " ");
      for (const { finding, requirement } of comparison.items) {
        if (finding.status === "missing") continue;
        expect(finding.proof, `${name}: ${requirement.label}`).toBeDefined();
        const words = finding.proof?.text.split(" ").slice(0, 3).join(" ") ?? "?";
        expect(squeezed, `${name}: ${requirement.label}`).toContain(words.replace(/,$/, ""));
      }
    }
  });

  it("shows where the advert asks for it", () => {
    for (const { advert, comparison } of all) {
      const squeezed = advert.replace(/\s+/g, " ").toLowerCase();
      for (const { requirement } of comparison.items) expect(squeezed).toContain(requirement.line.replace(/\s+/g, " ").slice(0, 40).toLowerCase());
    }
  });

  it("gives less for a word in a list than for use in a job", () => {
    const advert = "Data Analyst\nRequirements\n- SQL\n- Excel";
    const base = "Asha Rao\nasha@example.com\n\nExperience\nAnalyst, Teal Foods\nJan 2024 - Dec 2024\n";
    const shown = match(`${base}• Wrote SQL reports in Excel for 12 shops\n`, advert);
    const named = match(`${base}• Answered questions from 12 shops\n\nSkills\nSQL, Excel\n`, advert);
    expect(shown.items.every((item) => item.finding.status === "shown")).toBe(true);
    expect(named.items.every((item) => item.finding.status === "named")).toBe(true);
    expect(scoreOf(shown).total).toBeGreaterThan(scoreOf(named).total + 10);
  });

  it("counts a related skill partly and says why", () => {
    const { items } = match("Dev\nExperience\nWeb Developer, Teal Foods\nJan 2024 - Dec 2024\n• Built the shop in Vue", "Frontend Developer\nRequirements\n- React\n- 1 year of experience");
    expect(items[0].finding.status).toBe("close");
    expect(items[0].finding.via).toMatchObject({ skill: "Vue" });
    expect(items[0].finding.credit).toBeGreaterThan(0.3);
    expect(items[0].finding.credit).toBeLessThan(0.8);
  });

  it("reads other words for the same work", () => {
    const { items } = match(resumes.accountant, adverts.accountantRole);
    const bank = items.find((item) => item.requirement.label === "Bank reconciliation");
    expect(bank?.finding.proof?.text).toContain("Reconcile 5 bank accounts");
  });
});

describe("the sum", () => {
  const comparison = match(SAMPLE_RESUME, SAMPLE_ADVERTS[0]);

  it("adds up to the number that is shown", () => {
    for (const [resume, advert] of PAIRS) {
      const score = scoreOf(match(resumes[resume], adverts[advert]));
      expect(score.parts.reduce((sum, part) => sum + part.points, 0) - score.heldBack).toBe(score.total);
      expect(score.parts.reduce((sum, part) => sum + part.max, 0)).toBe(100);
      for (const part of score.parts) expect(part.points).toBeLessThanOrEqual(part.max);
    }
  });

  it("gives the weight of a missing part to the others", () => {
    const score = scoreOf(match(resumes.cseFresher, "Web Intern\nRequirements\n- React\n- Git"));
    expect(score.parts.map((part) => part.id)).toEqual(["must", "role"]);
    expect(score.parts[0].max).toBe(85);
  });

  it("goes up when something is learned and down when something is dropped", () => {
    const before = scoreOf(comparison).total;
    const jest = comparison.items.find((item) => item.requirement.label === "Jest");
    const react = comparison.items.find((item) => item.requirement.label === "React");
    if (!jest || !react) throw new Error("The sample changed");
    expect(scoreOf(comparison, change({ learned: new Set([jest.requirement.id]) })).exact).toBeCloseTo(scoreOf(comparison).exact + gainOf(comparison, jest), 5);
    expect(scoreOf(comparison, change({ dropped: new Set([react.requirement.id]) })).total).toBeLessThan(before - 4);
    expect(scoreOf(comparison, change({ learned: new Set(comparison.items.map((item) => item.requirement.id)) })).total).toBeGreaterThan(90);
  });

  it("moves the whole family: learning Jest covers unit testing", () => {
    const jest = comparison.items.find((item) => item.requirement.label === "Jest");
    const testing = comparison.items.find((item) => item.requirement.label === "Unit testing");
    const after = afterChange(comparison.items, change({ learned: new Set([jest?.requirement.id ?? ""]) }));
    expect(after.get(testing?.requirement.id ?? "")?.state).toBe("covered");
  });

  it("holds points back when a fresher applies for a senior job, and shows it", () => {
    const allSkills = "Fresher\nSkills\nJava, Spring Boot, PostgreSQL, Redis, Kafka, AWS, Kubernetes, microservices, system design, data structures\n\nProjects\nShop\n• Built with Java, Spring Boot, PostgreSQL, Redis, Kafka, AWS, Kubernetes, microservices, system design and data structures\nBlog\n• Java";
    const score = scoreOf(match(allSkills, adverts.seniorBackend));
    expect(score.heldBack).toBeGreaterThan(10);
    expect(score.total).toBeLessThan(45);
  });

  it("does not call other work close to this job", () => {
    const nurse = "Leela Thomas\n\nExperience\nStaff Nurse, St. Brigid Hospital\nJan 2019 - Dec 2024\n- Cared for 3 patients per shift";
    const developer = "Frontend Developer\nSagarmala Apps, Hyderabad\n\nMust have\n- JavaScript, HTML, CSS and React\n- 1 to 3 years of experience";
    expect(experienceSentence(match(nurse, developer))).toBe("You have 6 years of work, but none of it is close to this job. They ask for 1 to 3 years.");
  });

  it("lets the visitor correct the years", () => {
    expect(scoreOf(comparison, change({ years: 3 })).total).toBeGreaterThan(scoreOf(comparison).total);
    expect(scoreOf(comparison, change({ years: 0 })).total).toBeLessThan(scoreOf(comparison).total);
  });

  it("gives no number when there is nothing to compare", () => {
    expect(scoreOf(match(SAMPLE_RESUME, "hello there")).known).toBe(false);
    expect(verdictOf(match(SAMPLE_RESUME, "hello there")).id).toBe("unknown");
    expect(scoreOf(match("hello", SAMPLE_ADVERTS[0])).total).toBeLessThan(5);
  });
});

describe("the words around the number", () => {
  it("counts must-haves the way the labels show them", () => {
    const count = countMust(match(SAMPLE_RESUME, SAMPLE_ADVERTS[0]));
    expect(count).toEqual({ met: 4, close: 2, total: 9 });
  });

  it("suggests their word only for the same thing", () => {
    const [first] = findRewrites(match(SAMPLE_RESUME, SAMPLE_ADVERTS[0]));
    expect(first).toMatchObject({ theirs: "PostgreSQL", mine: "Postgres", after: "Saved routes and stops in PostgreSQL (Postgres)" });
    // Zendesk and Freshdesk are two products. Nobody should write the name of a tool they have not used.
    const other = match("Asha\nExperience\nSupport Associate, Teal Foods\nJan 2024 - Dec 2024\n• Answered 40 tickets a day in Freshdesk", "Support Associate\nRequirements\n- Zendesk\n- 1 year of experience");
    expect(findRewrites(other)).toEqual([]);
    expect(other.items[0].finding.status).toBe("close");
  });

  it("explains the gap and offers a smaller step", () => {
    expect(gapAdvice(match(resumes.cseFresher, adverts.seniorBackend))?.search).toContain("Junior Backend Engineer");
    expect(gapAdvice(match(resumes.icuNurse, adverts.staffNurse))?.title).toBe("Enough experience");
    expect(easierTitles("Senior Accountant - GST", 2)).toEqual(["Junior Accountant", "Associate Accountant"]);
    expect(easierTitles("", 0)).toEqual([]);
  });

  it("says check first when the advert asks for money, however good the number is", () => {
    const comparison = match(SAMPLE_RESUME, SAMPLE_ADVERTS[4]);
    expect(scoreOf(comparison).total).toBeGreaterThan(85);
    expect(verdictOf(comparison).title).toBe("Check this advert first");
  });
});

describe("the map of related skills", () => {
  it("only uses names from the list of skills", () => {
    for (const [have, asked] of [...PROVES, ...BOTH_WAYS]) {
      expect(skillNamed(have)?.name, have).toBe(have);
      expect(skillNamed(asked)?.name, asked).toBe(asked);
      expect(have).not.toBe(asked);
    }
  });

  it("has shares between 0 and 1 and no pair twice in the same direction", () => {
    const seen = new Set<string>();
    for (const [have, asked, share] of PROVES) {
      expect(share).toBeGreaterThan(0);
      expect(share).toBeLessThanOrEqual(1);
      expect(seen.has(`${have}>${asked}`), `${have}>${asked}`).toBe(false);
      seen.add(`${have}>${asked}`);
    }
  });
});
