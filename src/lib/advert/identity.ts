import { capitalise } from "@/lib/text/words";
import { sentencesOf } from "./lines";
import { readFact } from "./sections";
import type { AdvertLine, Pay, Seniority, YearsAsked } from "./types";

/** Last words of job titles. */
export const ROLE =
  /\b(?:engineer|developer|programmer|analyst|scientist|designer|architect|administrator|manager|lead|head|director|officer|executive|associate|assistant|specialist|consultant|coordinator|co-ordinator|supervisor|technician|operator|intern|internship|trainee|apprentice|nurse|doctor|physician|surgeon|pharmacist|therapist|physiotherapist|dietitian|radiographer|teacher|tutor|lecturer|professor|instructor|trainer|faculty|principal|counsell?or|accountant|auditor|bookkeeper|cashier|clerk|banker|planner|buyer|recruiter|marketer|strategist|writer|copywriter|editor|journalist|reporter|producer|photographer|videographer|animator|illustrator|artist|translator|interpreter|lawyer|advocate|counsel|paralegal|representative|agent|telecaller|caller|receptionist|secretary|driver|chef|cook|baker|waiter|barista|steward|housekeeper|guard|electrician|plumber|welder|fitter|carpenter|mechanic|machinist|surveyor|inspector|tester|sde|swe|sdet|sre|dba|tgt|pgt|prt|fresher|fellow|researcher|librarian|merchandiser|stylist|beautician|sales(?:man|person)|admin|owner|partner|ambassador|advisor|adviser|\w*entwickler(?:in)?|d[ée]veloppeu(?:r|se)|desarrollador(?:a)?|ing[ée]nieur(?:in)?|ingeniero)s?\b/i;

const TITLE_LABEL = /^(?:job )?(?:title|role|position|designation|post|profile|vacancy|opening|job role|job title|name of (?:the )?post|hiring|hiring for|role name)$/;
const COMPANY_LABEL = /^(?:(?:hiring )?(?:company|organi[sz]ation|employer|school|hospital|institute|client)(?: name)?|name of (?:the )?company)$/;

const LOOKING_FOR =
  /\b(?:looking (?:for|to hire)|hiring(?: for)?|seeking|searching for|in search of|requires?|need(?:s|ed)?|recruiting(?: for)?|join (?:us|our team) as|vacancy (?:for|of)|opening (?:for|of)|openings (?:for|of)|applications for the post of|post of|position of|role of|walk[- ]in (?:interview )?for|requirement (?:for|of))\s*:?\s+(?:(?:a|an|the|our|one|two|\d+|some|multiple|experienced|passionate|talented|skilled|motivated|dynamic|creative|enthusiastic|dedicated|qualified|smart|young|good|great|new|next|immediate|urgent)\s+(?:and\s+)?)*/i;

/** Cuts a title off where the location, the company or the working conditions begin. */
function trimTitle(text: string): string {
  let title = text
    .replace(/\s*\((?![^)]*(?:java|python|react|node|c#|c\+\+|php|ios|android|\.net|maths|science|english)[^)]*\))[^)]*\)?/gi, "")
    .replace(/^(?:urgent(?:ly)?\s+)?(?:hiring|required|wanted|vacancy|opening|need(?:ed)?|we need|looking for)\s*[:!–-]?\s*(?:an? )?/i, "")
    .replace(/^(?:job title|title|role|position|designation|post)\s*[:–-]\s*/i, "")
    .split(/\s+(?:at|@|in|for|to|who|with|having|from|based|near|required|needed|wanted|vacancy|and (?:join|be|work))\s+(?=\S)|\s+\d+\s*(?:\+|-|–|to|years?|yrs?)|\s+[|•·]\s+|,\s|\s[–—-]\s(?=(?:remote|hybrid|work|wfh|on-?site|full|part|\d|[A-Z][a-z]+(?:,|$|\s*\()))/)[0];
  // "Senior Engineer – Payments Platform": keep the part that names the role.
  const [head, ...rest] = title.split(/\s+[–—-]\s+/);
  if (rest.length && ROLE.test(head) && head.split(" ").length > 1 && !ROLE.test(rest.join(" ")) && rest.join(" ").split(" ").length > 1) title = head;
  title = title.replace(/\s*[-–—|:,.!]+\s*$/, "").replace(/\s+/g, " ").trim();
  title = capitalise(title);
  if (title === title.toUpperCase() && title.length > 5) {
    title = title.toLowerCase().replace(/(^|[\s/(-])([a-z])/g, (whole, before: string, letter: string) => before + letter.toUpperCase());
    title = title.replace(/\b(Icu|Tgt|Pgt|Prt|Hr|It|Ui|Ux|Qa|Seo|Bpo|Ot|Sde|Net|Ai|Ml)\b/g, (word) => word.toUpperCase());
  }
  return title;
}

function isTitle(text: string): boolean {
  const words = text.split(/\s+/);
  return ROLE.test(text) && words.length <= 9 && text.length <= 80 && !/[.!?]\s|\b(?:you|we|our|your|will|must|should|is|are|experience|years?|please|looking|report)\b/i.test(text);
}

export function findTitle(lines: AdvertLine[]): string | undefined {
  for (const line of lines) {
    const fact = readFact(line.text);
    if (fact && TITLE_LABEL.test(fact.label) && fact.value.length < 90 && (ROLE.test(fact.value) || /title|designation|position|post$/.test(fact.label))) {
      const title = trimTitle(fact.value);
      if (title) return title;
    }
  }
  // Most adverts open with the title. A short line with a role word in it near the top is almost always the title.
  for (const line of lines.slice(0, 8)) {
    const fact = readFact(line.text);
    if (line.section === "about" || (fact && COMPANY_LABEL.test(fact.label))) continue;
    for (const sentence of sentencesOf(line.text).slice(0, 2)) {
      const title = trimTitle(sentence);
      if (isTitle(title) && title.length >= 4) return title;
    }
  }
  for (const line of lines.slice(0, 30)) {
    const match = line.text.match(LOOKING_FOR);
    if (!match || match.index === undefined) continue;
    const rest = trimTitle(line.text.slice(match.index + match[0].length).split(/[.;!]\s|\s(?:to|who|with|that)\s/)[0]);
    if (isTitle(rest) && rest.length >= 4) return rest[0].toUpperCase() + rest.slice(1);
  }
  const short = lines.find((line) => line.section === "top" && line.text.length < 60 && isTitle(trimTitle(line.text)));
  if (short) return trimTitle(short.text);
  // Some sites use the field as the title: "Web Development".
  const first = lines[0]?.text ?? "";
  const plainName = /^[A-Z][A-Za-z&/+.# -]{3,40}$/.test(first) && first.split(" ").length <= 5 && !COMPANY_FORM.test(first);
  return plainName ? first : undefined;
}

const NOT_A_COMPANY =
  /^(?:us|the|our|we|you|this|that|company|team|role|job|position|it|and|a|an|now|for|immediately|urgently|currently|who|is|(?:we|you) (?:are|will|have).*|walk.*|remote|hybrid|india|work from home|anyone|everyone|candidates?|freshers?|students?|a manufacturing company.*|(?:a |an )?(?:leading|reputed|well known|fast|growing|global|private|small|startup).*)$/i;
const COMPANY_FORM = /\b(?:pvt\.? ?ltd|private limited|limited|ltd|llp|inc|gmbh|corp(?:oration)?|technologies|labs?|solutions|systems|software|services|studios?|hospitals?|clinic|school|college|university|academy|institute|foundation|bank|media|digital|foods?|industries|enterprises|engineering|motors|pharma|consulting|partners|group|learning|analytics|pay|health|retail|company)\b\.?/i;

function cleanCompany(name: string): string | undefined {
  const cleaned = name
    .split(/\s+[|•·]\s+|\s+·|\s+[–—-]\s+|[,;(!]|\.\s/)[0]
    .replace(/^(?:at|with|the company|m\/s\.?)\s+/i, "")
    .replace(/[’']s$/, "")
    .replace(/[\s.:-]+$/, "")
    .trim();
  // Names are written with capitals. "Weekly payment to bank" is a sentence.
  const isSentence = cleaned.split(" ").some((word) => /^[a-z]{4,}/.test(word));
  return !isSentence && cleaned.length >= 2 && cleaned.length <= 60 && !NOT_A_COMPANY.test(cleaned) && /[A-Z0-9]/.test(cleaned) ? cleaned : undefined;
}

const NAME = "([A-Z0-9][\\w&.'’+-]*(?:\\s+(?:(?:of|and|for|the|&)\\s+)?[A-Z0-9][\\w&.'’+-]*){0,5})";

export function findCompany(lines: AdvertLine[], title: string | undefined, rawText: string): string | undefined {
  for (const line of lines) {
    const fact = readFact(line.text);
    if (fact && COMPANY_LABEL.test(fact.label)) return cleanCompany(fact.value);
  }
  const text = lines.map((line) => line.text).join("\n");
  const patterns = [
    new RegExp(`${NAME}\\s+is an? (?:\\w+\\s+){0,2}(?:provider|company|startup|start-up|firm|agency|brand|manufacturer|platform|leader|studio|bank|hospital|school|retailer|organi[sz]ation)\\b`),
    new RegExp(`^${NAME}(?:,\\s*[A-Z][a-z]+)?(?:\\s*\\([^)]*\\))?\\s+(?:is|are|has been|invites|seeks|requires|wants|needs|makes|partners|builds|helps)\\b(?!\\s+(?:a plus|required|preferred|mandatory|must))`, "m"),
    new RegExp(`\\b(?:At|Join|join)\\s+${NAME}(?=[,.!\\s])`),
    new RegExp(`\\bat\\s+${NAME}(?=\\s*(?:[,.(!–-]|$))`, "m"),
    new RegExp(`\\bDie Firma\\s+${NAME}`),
  ];
  // The line after the title usually names the company: "Birchwood Foods Pvt Ltd · Pune".
  const titleAt = lines.findIndex((line) => title && line.text.toLowerCase().includes(title.toLowerCase()));
  for (const line of lines.slice(Math.max(0, titleAt), titleAt + 3)) {
    if (titleAt >= 0 && line.text.toLowerCase().includes((title ?? "").toLowerCase())) {
      // "Frontend Developer at Marigold Health" or "Title | Company"
      const rest = line.text.slice(line.text.toLowerCase().indexOf((title ?? "").toLowerCase()) + (title ?? "").length);
      const same = rest.match(new RegExp(`^\\s*(?:\\([^)]*\\)\\s*)?(?:at|@|[|–—,-]|for)\\s+${NAME}`));
      const name = same && cleanCompany(same[1]);
      if (name && COMPANY_FORM.test(name)) return name;
      continue;
    }
    if (line.section !== "top" && line.section !== "work") continue;
    const [first, ...after] = (sentencesOf(line.text).at(-1) ?? "").split(/\s+[|•·]\s+|\s+·\s*|\s[–—-]\s|,\s/).map((part) => part.trim());
    // "Tamarind Implements, Rajkot" right under the title: a name and then a place.
    const beforePlace = after.length > 0 && CITY.test(after.join(" ")) && first.split(" ").length <= 5 && /^[A-Z0-9]/.test(first) && !CITY.test(first) && !ROLE.test(first);
    const placed = beforePlace && !readFact(line.text)?.label.includes("location") ? cleanCompany(first) : undefined;
    if (placed) return placed;
    if (first.length <= 50 && first.split(" ").length <= 6 && COMPANY_FORM.test(first) && /^[A-Z0-9]/.test(first) && !ROLE.test(first)) {
      const name = cleanCompany(first);
      if (name) return name;
    }
  }
  for (const pattern of patterns) {
    const name = text.match(pattern)?.[1];
    const cleaned = name && cleanCompany(name);
    if (cleaned && !ROLE.test(cleaned) && !CITY.test(cleaned)) return cleaned;
  }
  // "About Papaya Studio" is removed from the lines because it is a heading, so look for it in the raw text.
  const heading = rawText.match(/^\s*About\s+((?!(?:the|us|our|you|this|company|role|job)\b)[A-Z][^\n:]{1,40}?)\s*:?\s*$/m)?.[1];
  if (heading) return cleanCompany(heading);
  const lead = lines.slice(0, 6).find((line) => line.text.length <= 60 && COMPANY_FORM.test(line.text) && /^[A-Z]/.test(line.text) && !ROLE.test(line.text) && !/[.!]$/.test(line.text) && line.section === "top" && !readFact(line.text));
  return lead ? cleanCompany(lead.text) : undefined;
}

/** Cities people see most in adverts. Anything else is still read when the advert says "Location:". */
export const CITY =
  /\b(?:Bengaluru|Bangalore|Hyderabad|Chennai|Mumbai|Navi Mumbai|Pune|Delhi|New Delhi|Noida|Greater Noida|Gurugram|Gurgaon|Kolkata|Ahmedabad|Jaipur|Kochi|Cochin|Thiruvananthapuram|Trivandrum|Coimbatore|Indore|Bhopal|Nagpur|Lucknow|Kanpur|Chandigarh|Mohali|Ludhiana|Surat|Vadodara|Rajkot|Visakhapatnam|Vizag|Vijayawada|Mysuru|Mysore|Mangalore|Mangaluru|Bhubaneswar|Patna|Ranchi|Guwahati|Dehradun|Nashik|Aurangabad|Madurai|Salem|Warangal|Goa|Faridabad|Ghaziabad|Raipur|Udaipur|Jodhpur|Agra|Varanasi|Kottayam|Kozhikode|Calicut|Thrissur|Tirupati|Guntur|Hubli|Belgaum|London|Manchester|Dublin|Berlin|Munich|Leipzig|Hamburg|Amsterdam|Paris|Madrid|Barcelona|Lisbon|Zurich|Vienna|Stockholm|Copenhagen|Oslo|Helsinki|Warsaw|Prague|New York|San Francisco|Seattle|Austin|Boston|Chicago|Toronto|Vancouver|Sydney|Melbourne|Auckland|Singapore|Dubai|Abu Dhabi|Doha|Riyadh|Kuala Lumpur|Dhaka|Colombo|Kathmandu|Nairobi|Lagos|Johannesburg|Cape Town|Cairo|Tokyo|Hong Kong)\b/i;

const SAME_CITY: Record<string, string> = { bangalore: "bengaluru", gurgaon: "gurugram", cochin: "kochi", trivandrum: "thiruvananthapuram", vizag: "visakhapatnam", mysore: "mysuru", mangalore: "mangaluru", calicut: "kozhikode", "new delhi": "delhi", "navi mumbai": "mumbai", "greater noida": "noida" };

export function cityIn(text: string): string | undefined {
  return text.match(CITY)?.[0];
}

export function sameCity(a: string, b: string): boolean {
  const key = (city: string) => SAME_CITY[city.toLowerCase()] ?? city.toLowerCase();
  return key(a) === key(b);
}

export function findPlace(lines: AdvertLine[]): Pick<import("./types").Advert, "location" | "workplace"> {
  const useful = lines.filter((line) => line.section !== "about" && line.section !== "legal");
  const text = useful.map((line) => line.text).join("\n");
  const labelled = useful.map((line) => readFact(line.text)).find((fact) => fact && /^(?:job |work |office )?locations?$/.test(fact.label))?.value;
  const location = labelled ? labelled.replace(/\s*\((?:hybrid|remote|on-?site|wfo).*$/i, "").slice(0, 60) : cityIn(text);
  const workplace = /\b(?:hybrid)\b/i.test(text)
    ? "hybrid"
    : /\b(?:remote|work from home|wfh|work from anywhere)\b/i.test(text) && !/\b(?:no|not)\s+(?:a )?remote\b/i.test(text)
      ? "remote"
      : /\b(?:on-?site|work from office|wfo|in[- ]office)\b/i.test(text)
        ? "office"
        : undefined;
  return { location, workplace };
}

export function findSeniority(title = "", years: YearsAsked | null, text = ""): Seniority | undefined {
  if (/\bintern(?:ship)?\b/i.test(title) || /\bselected interns?\b|\bthis is an? (?:\w+ )?internship\b/i.test(text)) return "intern";
  if (/\b(?:lead|head|principal|staff (?:engineer|developer|designer)|director|vp|vice president|chief|architect)\b/i.test(title)) return "lead";
  if (/\b(?:senior|sr\.?|snr)\b/i.test(title)) return "senior";
  if (/\b(?:fresher|trainee|graduate|entry|apprentice)\b/i.test(title)) return "entry";
  if (/\b(?:junior|jr\.?)\b/i.test(title)) return "junior";
  if (!years) return undefined;
  if (years.min >= 8) return "lead";
  if (years.min >= 5) return "senior";
  if (years.min >= 2) return "mid";
  return years.min >= 1 ? "junior" : "entry";
}

const RUPEES = /(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)\s*(k|lakhs?|lacs?)?(?:\s*(?:-|–|to)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k|lakhs?|lacs?)?)?/i;
const LPA = /(\d+(?:\.\d+)?)\s*(?:(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*)?(?:lpa|lakhs? (?:per|p\.?) ?a|lacs? (?:per|p\.?) ?\.?a|l\.p\.a|lakhs?|lacs?)\b/i;
const FOREIGN = /(?:[$€£]|usd|eur|gbp|aed)\s*[\d,]+(?:\.\d+)?k?(?:\s*(?:-|–|to)\s*[$€£]?\s*[\d,]+(?:\.\d+)?k?)?/i;

function amount(text: string, unit = ""): number {
  const value = Number(text.replace(/,/g, ""));
  if (/^k/i.test(unit)) return value * 1000;
  return /^la/i.test(unit) ? value * 100_000 : value;
}

export function findPay(lines: AdvertLine[]): Pay | undefined {
  for (const line of lines) {
    // Budgets, sales figures and fees are money too, but not pay.
    if (!/\b(?:salary|ctc|pay|package|stipend|lpa|earn|income|per (?:month|annum|year|day|week)|p\.?[am]\.?|compensation)\b|\/ ?(?:month|year|day)\b/i.test(line.text) || /\b(?:budget|fee|deposit|revenue|turnover|payments? (?:a|per) month|manag)/i.test(line.text)) continue;
    const lpa = line.text.match(LPA);
    if (lpa) return { text: lpa[0].trim(), monthlyRupees: Math.round((Number(lpa[2] ?? lpa[1]) * 100_000) / 12) };
    const rupees = line.text.match(RUPEES);
    if (rupees && /\d{3}/.test(rupees[0].replace(/\D/g, "") + (rupees[2] ?? rupees[4] ? "000" : ""))) {
      const top = amount(rupees[3] ?? rupees[1], rupees[4] ?? rupees[2]);
      const period = line.text.slice((rupees.index ?? 0) + rupees[0].length).match(/^\s*(?:\/-)?\s*(?:\/|per|a|an|every|p\.?)?\s*(day|daily|week|weekly|month|monthly|m\b|year|annum|a\b)/i)?.[1]?.toLowerCase() ?? "";
      const factor = period.startsWith("d") ? 26 : period.startsWith("w") ? 4.33 : period.startsWith("m") ? 1 : period.startsWith("y") || period.startsWith("a") ? 1 / 12 : top >= 150_000 ? 1 / 12 : 1;
      const words = period ? ` per ${period.replace(/^m\b/, "month").replace(/^(day|daily)$/, "day").replace("weekly", "week").replace("monthly", "month")}` : "";
      return { text: `${rupees[0].trim()}${words}`, monthlyRupees: Math.round(top * factor) };
    }
    const foreign = line.text.match(FOREIGN);
    if (foreign) return { text: foreign[0].trim() };
  }
  return undefined;
}
