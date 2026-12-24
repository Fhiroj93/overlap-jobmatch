import { batchYears, LANGUAGES } from "@/lib/advert/conditions";
import { degreeLevels, type DegreeLevel } from "@/lib/advert/education";
import { cityIn, ROLE } from "@/lib/advert/identity";
import type { ReadDocument } from "@/lib/documents/read-document";
import { parseResume, type Entry, type SectionKind } from "@/lib/resume/parse";
import { findSkills, isHardSkill, onlyInContext, type SkillHit } from "@/lib/resume/skills";

/** Where a line stands in the résumé. A skill used in a job proves more than a word in a list. */
export type Place = "job" | "project" | "certificate" | "education" | "summary" | "skills" | "other";

export interface EvidenceLine {
  text: string;
  place: Place;
  /** "Web Developer Intern, Nimbus Tech" or the name of the section. */
  where: string;
  hits: SkillHit[];
}

export interface ResumeJob {
  title: string;
  organisation: string;
  months: number;
  text: string;
}

export interface ResumeFacts {
  name?: string;
  lines: EvidenceLine[];
  /** Skills that can be learned and tested. */
  skills: SkillHit[];
  softSkills: string[];
  jobs: ResumeJob[];
  projects: number;
  /** Total time worked, or null when we could not find any dates or numbers. */
  years: number | null;
  /** True when the number comes from a sentence such as "3 years of experience", not from dates. */
  yearsFromText: boolean;
  titles: string[];
  degree?: { level: DegreeLevel; text: string; endYear?: number };
  education: string;
  languages: string[];
  city?: string;
  text: string;
  wordCount: number;
}

const PLACES: Record<SectionKind, Place> = {
  experience: "job",
  projects: "project",
  achievements: "project",
  volunteering: "project",
  publications: "project",
  certifications: "certificate",
  education: "education",
  summary: "summary",
  skills: "skills",
  languages: "other",
  interests: "other",
  references: "other",
  contact: "other",
  other: "other",
};

const PLACE_NAMES: Record<Place, string> = {
  job: "Work experience",
  project: "Projects",
  certificate: "Certificates",
  education: "Education",
  summary: "Summary",
  skills: "Skills list",
  other: "Résumé",
};

const BULLET = /^\s*(?:[•*▸►‣◦○✓✔➔➤→·]|[-–—](?=\s)|\d{1,2}[.)](?=\s))\s*/;
const tidy = (text: string) => text.replace(BULLET, "").replace(/\s+/g, " ").trim();

const nameOf = (entry: Entry) => [entry.title, entry.organisation].filter(Boolean).join(", ");

function yearsInText(text: string): number | null {
  const match = text.match(/(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)(?!\s*old)[^.\n]{0,60}\b(?:experience|experienced|as an?|in)\b|experience\s*(?:of|:)?\s*(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)/i);
  const value = Number(match?.[1] ?? match?.[2]);
  return match && value <= 45 ? value : null;
}

export function readFacts(document: ReadDocument): ResumeFacts {
  const resume = parseResume(document);
  const all = onlyInContext(resume.skills, resume.skills);
  const lines: EvidenceLine[] = [];
  const seen = new Set<string>();
  const add = (raw: string, place: Place, where: string) => {
    const text = tidy(raw);
    const key = text.toLowerCase();
    if (text.length < 2 || seen.has(key)) return;
    seen.add(key);
    lines.push({ text: text.slice(0, 600), place, where, hits: onlyInContext(findSkills(text), all) });
  };

  // Entries first: they join wrapped lines and know which job they belong to.
  for (const [entries, place] of [[resume.experience, "job"], [resume.projects, "project"]] as const) {
    for (const entry of entries) {
      const where = nameOf(entry) || PLACE_NAMES[place];
      for (const bullet of entry.bullets) add(bullet, place, where);
      if (entry.title) add(nameOf(entry), place, where);
    }
  }
  for (const section of resume.sections) {
    const place = PLACES[section.kind];
    if (place === "job" || place === "project") {
      if (section.kind !== "experience" && section.kind !== "projects") for (const line of section.lines) add(line.text, place, section.title || PLACE_NAMES[place]);
      continue;
    }
    for (const line of section.lines) add(line.text, place, section.title && place !== "skills" ? section.title.replace(/:$/, "") : PLACE_NAMES[place]);
  }

  // A link to their code is better proof than the word "GitHub" in a list. It says nothing about how much is there.
  if (resume.contact.github) lines.push({ text: resume.contact.github, place: "certificate", where: "Your GitHub link", hits: findSkills("GitHub, Git") });

  const education = resume.sections
    .filter((section) => section.kind === "education")
    .flatMap((section) => section.lines.map((line) => line.text))
    .join("\n");
  const studied = education || document.text;
  const level = degreeLevels(studied).sort((a, b) => b - a)[0];
  const degreeLine = level ? studied.split("\n").find((line) => degreeLevels(line).includes(level)) : undefined;
  const degreeAt = degreeLine ? studied.indexOf(degreeLine) : 0;
  const endYears = [...(degreeLine ? studied.slice(degreeAt, degreeAt + 220) : "").matchAll(/\b20\d{2}\b/g)].map((match) => Number(match[0])).slice(0, 2);
  const batch = batchYears(document.text);

  const fromDates = resume.experienceMonths > 0 ? resume.experienceMonths / 12 : null;
  const fromText = yearsInText(`${resume.summary}\n${resume.sections[0]?.lines.map((line) => line.text).join("\n") ?? ""}\n${document.text.slice(0, 1200)}`);
  const headline = document.lines
    .slice(0, 6)
    .flatMap((line) => line.text.split(/\s+[|•·]\s+/))
    .filter((part) => ROLE.test(part) && part.split(" ").length <= 7 && !/[@.]/.test(part));
  const languageText = document.text.split("\n").filter((line) => /\blanguages?\b/i.test(line) || LANGUAGES.filter((name) => line.includes(name)).length >= 2).join("\n");

  return {
    name: resume.name,
    lines,
    skills: all.filter(isHardSkill),
    softSkills: all.filter((skill) => !isHardSkill(skill)).map((skill) => skill.name),
    jobs: resume.experience
      .filter((entry) => entry.title || entry.bullets.length)
      .map((entry) => ({ title: entry.title, organisation: entry.organisation, months: entry.months ?? 0, text: entry.bullets.join("\n") })),
    projects: resume.projects.filter((entry) => entry.title && (entry.bullets.length || resume.projects.length > 1)).length,
    years: fromDates ?? fromText,
    yearsFromText: fromDates === null && fromText !== null,
    titles: [...new Set([...resume.experience.map((entry) => entry.title).filter((title) => title && title.length < 80), ...headline])],
    degree: level ? { level, text: tidy(degreeLine ?? ""), endYear: batch[0] ?? (endYears.length ? Math.max(...endYears) : undefined) } : undefined,
    education: studied.slice(0, 1500),
    languages: LANGUAGES.filter((name) => new RegExp(`\\b${name}\\b`, "i").test(languageText)),
    city: cityIn(resume.contact.location ?? "") ?? cityIn(document.text.slice(0, 400)),
    text: document.text,
    wordCount: document.text.split(/\s+/).filter(Boolean).length,
  };
}
