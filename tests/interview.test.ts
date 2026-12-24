import { describe, expect, it } from "vitest";
import { LEARNING } from "@/data/learning";
import { QUESTIONS } from "@/data/questions";
import { SAMPLE_ADVERTS, SAMPLE_RESUME } from "@/data/samples";
import { readAdvert } from "@/lib/advert/read-advert";
import { readPlainText } from "@/lib/documents/read-document";
import { readTopics } from "@/lib/interview/topics";
import { readFacts } from "@/lib/match/facts";
import { compare } from "@/lib/match/score";
import { NO_CHANGE } from "@/lib/match/what-if";
import { skillNamed } from "@/lib/resume/skills";

const comparison = compare(readFacts(readPlainText(SAMPLE_RESUME)), readAdvert(SAMPLE_ADVERTS[0]));

describe("interview topics", () => {
  it("only knows questions for skills in the list", () => {
    for (const [name, pair] of Object.entries(QUESTIONS)) {
      expect(skillNamed(name)?.name, name).toBe(name);
      for (const question of pair) expect(question.length).toBeGreaterThan(12);
    }
  });

  it("asks about lines that are really in the résumé", () => {
    const { have } = readTopics(comparison, NO_CHANGE, QUESTIONS, LEARNING);
    expect(have.length).toBeGreaterThanOrEqual(4);
    expect(have[0].label).toBe("React");
    for (const topic of have) if (topic.quote) expect(SAMPLE_RESUME).toContain(topic.quote);
    const quotes = have.flatMap((topic) => topic.quote ?? []);
    expect(new Set(quotes).size).toBe(quotes.length);
  });

  it("prepares an honest answer for every gap", () => {
    const { gaps } = readTopics(comparison, NO_CHANGE, QUESTIONS, LEARNING);
    expect(gaps[0].questions[0]).toContain("We ask for 1 to 3 years, you have 6 months");
    for (const topic of gaps) expect(topic.answer).toMatch(/\[/);
    expect(gaps.map((topic) => topic.label)).toContain("TypeScript");
  });

  it("moves a skill away from the gaps once it is learned", () => {
    const typescript = comparison.items.find((item) => item.requirement.label === "TypeScript");
    const { gaps } = readTopics(comparison, { ...NO_CHANGE, learned: new Set([typescript?.requirement.id ?? ""]) }, QUESTIONS, LEARNING);
    expect(gaps.map((topic) => topic.label)).not.toContain("TypeScript");
  });
});
