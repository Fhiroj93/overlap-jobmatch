import type { PlainLine } from "./lines";
import type { AdvertLine, AdvertSection } from "./types";

/**
 * Headings, in the order they are tried. Written without punctuation, in lower case.
 * Each pattern must match the whole line: "Day to day" is a heading, "Day to day accounting in Tally" is not.
 */
const HEADINGS: [AdvertSection, RegExp][] = [
  [
    "nice",
    /^(?:(?:nice|good|great) to haves?(?: skills?)?|preferred(?: (?:skills?|qualifications?|experience|requirements?|candidate|criteria|but not required|and))*|(?:bonus|brownie|extra|plus)(?: (?:points?|skills?|credit))?(?: (?:for|if)(?: you(?: have)?)?)?|(?:it s )?(?:a )?plus if(?: you(?: have)?)?|desirable(?: (?:skills?|criteria|experience|qualifications?))?|desired (?:skills?|qualifications?)|(?:an? )?added advantages?|additional (?:skills?|qualifications?|advantages?)|optional(?: skills?)?|(?:it )?would be (?:great|nice|a plus)(?: if(?: you(?: have)?)?)?|even better(?: if(?: you(?: have)?)?)?|(?:skills? )?(?:that )?(?:will|would) (?:help you )?(?:set you apart|stand out)|what would be (?:great|nice))$/,
  ],
  [
    "work",
    /^(?:(?:(?:key|main|core|your|job|primary|major|the|daily|day to day|typical) )*(?:job )?(?:responsibilit(?:y|ies)|duties|tasks|accountabilit(?:y|ies))(?: (?:and (?:duties|responsibilities|tasks|accountabilities)|of the role|include))?|(?:key |your )?roles? (?:and )?responsibilit(?:y|ies)|what (?:you ll|you will|will you|you)(?: be)? (?:do|doing|work on|working on|own)(?: here| in this role)?|(?:in this role )?you(?: ll| will)(?: be)?|(?:about )?(?:the|this) (?:role|job|work|position|opportunity|internship)|about (?:role|job|position)|about the (?:(?:work from home|part time|in office) )?(?:job|internship)(?: (?:job|internship))*|(?:job|role|position|work) (?:description|summary|overview|purpose|profile|role|details|responsibilities?)|jd|description|summary|overview|(?:your )?day to day(?: (?:work|activities))?|in this role|your (?:role|mission|impact|day|work|job|tasks)|key result areas|kras?|how you ll (?:make an impact|spend your (?:time|day))|(?:selected|the) interns? s? ?day to day responsibilities include|what (?:the|this) (?:job|role) (?:is|involves|looks like))$/,
  ],
  [
    "must",
    /^(?:(?:(?:minimum|basic|essential|key|core|main|general|job|role|position|mandatory|candidate|professional|technical|functional|required|relevant|necessary|the|our|other|academic|educational|personal|critical|top|primary|specific|soft|hard|language) )*(?:requirements?|qualifications?|skills?|skill set|skillsets?|eligibility|criteria|competenc(?:y|ies)|experience|expertise|prerequisites?|abilities|attributes|education|knowledge|certifications?|tools|technologies|tech stack|stack)(?: (?:and|or) (?:requirements?|qualifications?|skills?|experience|education|abilities|competencies|expertise|knowledge|tools|technologies|eligibility|attributes))*(?: (?:required|needed|criteria|set|we need|we expect|you need|you ll need|for (?:this|the) (?:role|job|position)|s required))?|skill ?s? required|what (?:we re|we are|are we|you ll|you will|you|we) (?:looking for|look for|need|bring|have|expect|require|will need|will bring|should have)(?: to (?:have|succeed|bring))?(?: in you)?|who (?:you are|are you|we re looking for|we are looking for|(?:can|should) apply|is this for)|you (?:have|bring|are|need|should have|must have|ve got|ll have)|about you|your (?:profile|background|skills?|experience|qualifications?|toolkit)|must haves?(?: skills?)?|(?:the )?ideal candidate(?: (?:profile|will have|has|should have|is))?|desired candidate(?: profile)?|candidate profile|profile|we (?:re|are) looking for|looking for|we (?:expect|need|want)|to (?:succeed|be successful|qualify|excel)(?: in (?:this|the) (?:role|job|position))?|what it takes|only those candidates can apply who|mandatory|required|requirement)$/,
  ],
  [
    "benefits",
    /^(?:(?:what )?(?:we|you) (?:offer|get|ll get)|what s in it for you|(?:(?:perks|benefits|compensation|salary|pay|package|remuneration|stipend|incentives|rewards)(?: (?:and|details|range|offered|package|structure|on offer))* ?)+|our offer|why you ll (?:love|like) (?:it|this|working here|us|working with us)|why (?:join|work|choose|consider)(?: (?:us|with us|for us|here|at .{2,24}|.{2,24}))?|employee benefits)$/,
  ],
  [
    "apply",
    /^(?:how to apply|to apply|apply(?: (?:here|now|by|via|at|online|today))*|application (?:process|instructions?|deadline|procedure)|(?:selection|interview|hiring|recruitment) (?:process|rounds?|procedure)|contact(?: (?:us|details|person|information|no|number))?|interested(?: candidates?)?|next steps|walk in(?: (?:details|venue|date|time))*|(?:interview )?venue(?: details)?|time and venue|date and time)$/,
  ],
  ["legal", /^(?:.{0,20}equal (?:employment )?opportunit(?:y|ies)(?: employer| employment)?(?: statement)?|eeo(?: statement)?|diversity(?: (?:and|equity|inclusion|statement|belonging))*|inclusion(?: .{2,30})?|disclaimer|privacy(?: (?:notice|statement))?|our commitment to .{2,40}|reasonable accommodations?)$/],
  [
    "about",
    /^(?:about (?:us|our company|the (?:company|team|organi[sz]ation|firm|client|school|hospital|brand|startup|employer)|.{2,40})|who (?:we are|are we)|(?:company|organi[sz]ation) (?:overview|profile|description|info|information|details|summary)|our (?:story|mission|values|culture|vision|team|company|client|purpose)|life at .{2,30}|culture(?: and values)?|the (?:company|team|employer)|meet the team|introduction)$/,
  ],
];

/** Labels with one short value after them. They describe the job but do not start a new part of the advert. */
const FACT_LABEL =
  /^(?:job )?(?:location|company|company name|employer|organi[sz]ation|employment type|job type|type|industry(?: type)?|department|functional area|role category|openings?|vacanc(?:y|ies)|no of (?:openings|vacancies|posts)|notice period|shift(?: timings?)?|timings?|working (?:days|hours)|date|start date|joining|duration|gender|age(?: limit)?|title|role|designation|position|post|job role|job title|email|phone|website|mode|workplace|work mode|reports to|team)$/;

function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function sectionFor(heading: string): AdvertSection | null {
  const words = normalise(heading);
  if (!words || words.split(" ").length > 9) return null;
  return HEADINGS.find(([, pattern]) => pattern.test(words))?.[0] ?? null;
}

/** "Location: Pune" gives { label: "location", value: "Pune" }. */
export function readFact(text: string): { label: string; value: string } | null {
  const match = text.match(/^([A-Za-z][A-Za-z /&().'’-]{1,34}?)\s*(?::|\s[-–—]\s)\s*(\S.*)$/);
  return match ? { label: normalise(match[1]), value: match[2].trim() } : null;
}

/** Gives every line the part of the advert it belongs to. */
export function assignSections(lines: PlainLine[]): AdvertLine[] {
  const result: AdvertLine[] = [];
  let section: AdvertSection = "top";
  for (const line of lines) {
    const text = line.text.replace(/\s*[:：]\s*$/, "");
    // A bullet with one word such as "Skills" is an item, not a heading, unless it ends with a colon.
    const canBeHeading = !/[.!]$/.test(line.text) && text.length < 90 && (!line.bullet || /[:：?]\s*$/.test(line.text) || normalise(text).split(" ").length > 1);
    const whole = canBeHeading ? sectionFor(text) : null;
    if (whole) {
      section = whole;
      continue;
    }
    const fact = readFact(line.text);
    if (fact && !FACT_LABEL.test(fact.label)) {
      const inline = sectionFor(fact.label);
      if (inline) {
        section = inline;
        result.push({ text: fact.value, section, bullet: line.bullet });
        continue;
      }
    }
    // Facts such as "Location: Pune" can stand anywhere, even after "Benefits".
    result.push({ text: line.text, section: fact && FACT_LABEL.test(fact.label) ? "top" : section, bullet: line.bullet });
  }
  return result;
}
