import { describe, expect, it } from "vitest";
import { readAdvert } from "@/lib/advert/read-advert";
import { kindOfText, splitJobs } from "@/lib/advert/kind";
import { readYears } from "@/lib/advert/years";
import { toLines } from "@/lib/advert/lines";
import { assignSections } from "@/lib/advert/sections";
import * as adverts from "./fixtures/adverts";
import * as resumes from "./fixtures/resumes";

const labels = (text: string, importance?: "must" | "nice") =>
  readAdvert(text)
    .requirements.filter((item) => !importance || item.importance === importance)
    .map((item) => item.label);
const yearsIn = (text: string) => readYears(assignSections(toLines(text)), undefined);

describe("years of experience", () => {
  it.each([
    ["3+ years of experience in sales", 3, null],
    ["2-4 yrs exp required", 2, 4],
    ["Experience: 0-1 year", 0, 1],
    ["At least five years of experience as an accountant", 5, null],
    ["Minimum 2 years experience", 2, null],
    ["Freshers can apply", 0, null],
    ["1 to 3 years of experience, internships count", 1, 3],
  ])("reads %s", (text, min, max) => {
    const years = yearsIn(text);
    expect(years?.min).toBe(min);
    if (max !== null) expect(years?.max).toBe(max);
  });

  it("does not take a contract length or the age of the company for experience", () => {
    expect(yearsIn("We have been making furniture for 25 years")).toBeNull();
    expect(yearsIn("Duration: 6 months, stipend Rs. 15,000")).toBeNull();
  });
});

describe("reading an advert", () => {
  it("finds title, company, place, years and pay", () => {
    const advert = readAdvert(adverts.dataAnalyst);
    expect(advert.title).toBe("Data Analyst");
    expect(advert.company).toBe("Birchwood Foods Pvt Ltd");
    expect(advert.location).toContain("Pune");
    expect(advert.workplace).toBe("hybrid");
    expect(advert.years).toMatchObject({ min: 1, max: 2 });
    expect(advert.pay?.text).toContain("5 - 7 LPA");
    expect(advert.detail).toBe("good");
  });

  it("separates must-have from nice-to-have and keeps the line that asks", () => {
    const advert = readAdvert(adverts.dataAnalyst);
    expect(labels(adverts.dataAnalyst, "must")).toEqual(expect.arrayContaining(["SQL"]));
    expect(labels(adverts.dataAnalyst, "nice")).toEqual(expect.arrayContaining(["Python", "A/B testing"]));
    for (const item of advert.requirements) expect(adverts.dataAnalyst).toContain(item.line);
  });

  it("treats a list of alternatives as one requirement", () => {
    const tools = readAdvert(adverts.dataAnalyst).requirements.find((item) => item.options.includes("Power BI"));
    expect(tools?.options).toEqual(expect.arrayContaining(["Power BI", "Tableau", "Looker"]));
  });

  it("gives the same result when the page around the advert was copied too", () => {
    const clean = readAdvert(adverts.dataAnalyst);
    const messy = readAdvert(adverts.dataAnalystMessy);
    expect(messy.title).toBe(clean.title);
    expect(messy.company).toBe(clean.company);
    expect(messy.requirements.map((item) => item.id).sort()).toEqual(clean.requirements.map((item) => item.id).sort());
    expect(messy.ignored.length).toBeGreaterThan(20);
    expect(messy.ignored.some((line) => line.reason === "cookies")).toBe(true);
  });

  it("works outside of software", () => {
    expect(labels(adverts.staffNurse)).toEqual(expect.arrayContaining(["Critical care", "BLS and ACLS", "Infection control"]));
    expect(labels(adverts.accountantRole)).toEqual(expect.arrayContaining(["GST", "TDS", "Tally Prime"]));
    expect(labels(adverts.mathsTgt)).toEqual(expect.arrayContaining(["Lesson planning", "Classroom management"]));
  });

  it("finds words that are not in our list of skills", () => {
    const advert = readAdvert("Beekeeper\nHoney House, Coorg\n\nRequirements\n- Experience with queen rearing\n- Knowledge of hive inspection and honey extraction\n- 2 years of experience");
    expect(advert.requirements.map((item) => item.label.toLowerCase()).join(" ")).toMatch(/queen rearing/);
    expect(advert.requirements.every((item) => item.kind === "phrase")).toBe(true);
  });

  it("reads the years next to the word fresher, also in the title", () => {
    const { years } = readAdvert("Frontend Developer (Fresher / 0-2 years)\nSagarmala Apps, Hyderabad\n\nMust have\n- JavaScript, HTML and CSS\n- Git");
    expect(years).toMatchObject({ min: 0, max: 2 });
  });

  it("does not ask freshers for the job they are applying for", () => {
    expect(labels(adverts.salesFresher)).not.toContain("Business development");
  });
});

describe("adverts that need care", () => {
  const checks = (text: string) => readAdvert(text).checks.map((check) => check.id);

  it("warns about fees, identity papers and borrowed names", () => {
    expect(checks(adverts.scamDataEntry)).toEqual(expect.arrayContaining(["payment", "documents", "personal-email", "guarantee"]));
    expect(checks(adverts.scamDataEntry)[0]).toBe("payment");
  });

  it("never calls anyone a fraud and always says what to do", () => {
    for (const text of Object.values(adverts)) {
      for (const check of readAdvert(text).checks) {
        expect(`${check.title} ${check.why} ${check.action}`).not.toMatch(/\b(?:scam|fraud|fake|criminal|cheat)/i);
        expect(check.action.length).toBeGreaterThan(20);
      }
    }
  });

  it("stays quiet about ordinary adverts", () => {
    for (const text of [adverts.dataAnalyst, adverts.staffNurse, adverts.mathsTgt, adverts.seniorBackend, adverts.designEngineer]) {
      expect(readAdvert(text).checks.filter((check) => check.weight === 3)).toEqual([]);
    }
  });

  it("does not mistake a company that sells payment software for a request for money", () => {
    expect(checks("Backend Developer\nIronwood Pay, Pune\nWe build payment pages and handle registration fees for schools.\nRequirements\n- Java\n- 2 years of experience")).not.toContain("payment");
  });

  it("says when work is unpaid", () => {
    expect(checks(adverts.unpaidInternship)).toContain("unpaid");
  });
});

describe("texts that are not one English advert", () => {
  it("notices very short adverts", () => {
    expect(readAdvert(adverts.tooShort).detail).toBe("thin");
    expect(readAdvert("hello").detail).toBe("empty");
  });

  it("names the other language", () => {
    expect(readAdvert(adverts.german).otherLanguage).toBe("German");
    expect(readAdvert(adverts.hindi).otherLanguage).toMatch(/Hindi/);
    expect(readAdvert(adverts.dataAnalyst).otherLanguage).toBeNull();
  });

  it("splits several jobs in one paste", () => {
    const jobs = splitJobs(adverts.threeJobs);
    expect(jobs).toHaveLength(3);
    expect(jobs.map((job) => readAdvert(job).title)).toEqual(["Frontend Developer", "Backend Developer", "UI/UX Designer"]);
    expect(splitJobs(adverts.dataAnalyst)).toHaveLength(1);
  });

  it("tells a résumé from an advert", () => {
    for (const text of Object.values(resumes)) expect(kindOfText(text)).toBe("resume");
    for (const [name, text] of Object.entries(adverts)) {
      if (!["tooShort", "hindi", "german"].includes(name)) expect(kindOfText(text), name).toBe("advert");
    }
  });
});

describe("strange input", () => {
  it.each([
    ["nothing", ""],
    ["spaces", " \n\t \n"],
    ["emoji", "🚀🚀🚀 🎉\n🔥"],
    ["markup", "<script>alert(1)</script><img src=x onerror=alert(1)>\n<b>Developer</b>"],
    ["one endless word", "a".repeat(60_000)],
    ["many commas", ", or ".repeat(12_000)],
    ["many brackets", "((((((((((((".repeat(3000)],
    ["many numbers", "10 to 20 years ".repeat(4000)],
    ["many bullets", "• \n".repeat(20_000)],
  ])("survives %s quickly", (_, text) => {
    const start = performance.now();
    const advert = readAdvert(text);
    expect(advert.requirements.length).toBeLessThan(200);
    expect(performance.now() - start).toBeLessThan(2500);
  });
});
