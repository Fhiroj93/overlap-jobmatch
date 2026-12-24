import type { PlainLine } from "./lines";
import type { IgnoredLine, IgnoreReason } from "./types";

/**
 * Text that belongs to the job site, not to the job. When you copy a whole page you get menus, cookie notices
 * and other jobs too. We take those lines out and show the visitor which ones.
 */
const PATTERNS: [IgnoreReason, RegExp][] = [
  ["cookies", /\bcookies?\b.*\b(?:accept|policy|consent|preferences?|settings|experience|use|continue|improve)|\b(?:accept|use|manage|reject)\b.*\bcookies?\b|^(?:accept|reject|decline|got it|i agree|accept all|reject all|manage preferences|allow all)$/i],
  [
    "menu",
    /^(?:skip to (?:main )?content|home|menu|search|jobs|my jobs|find jobs|browse jobs|companies|services|internships|courses|messaging|notifications?|my network|network|me|profile|log ?in|sign ?in|sign ?up|register|join now|log ?out|premium|try premium.*|for (?:employers|business|recruiters)|post a job|help|help cent(?:er|re)|support|faqs?|contact us|blog|pricing|about|accessibility|language|english \(.*\)|settings|dashboard|resources|salaries|reviews|interviews|talent solutions|ad choices|privacy(?: (?:&|and) terms| policy)?|terms(?: (?:of (?:use|service)|and conditions|& conditions))?|site ?map|download (?:the )?app|get the app|back to (?:search|results|jobs).*|see all|next|previous)$/i,
  ],
  [
    "button",
    /^(?:(?:easy |quick |1-click )?apply(?: now| on company (?:site|website)| here| online)?|save(?:d| job| this job| for later)?|save .{3,70} at .+|share(?: this job| job)?|report(?: this)?(?: job| listing)?|follow|print|copy link|email (?:this )?job|show (?:more|less|all)(?: options)?|(?:see|read|view|load) (?:more|less|all|details|full (?:job )?description).*|send me (?:similar )?jobs.*|(?:set|create|get) (?:job )?alerts?.*|get notified.*|register to apply|log ?in to apply|sign in to (?:apply|save|view).*|message|connect|refer(?: a friend)?|am i a good fit.*|show match details|tailor my resume.*|help me stand out|people you can reach out to|meet the hiring team|how your profile and resume fit this job|earn certifications in these skills|learn (?:web development|business communication|[a-z .+#]{2,30}))$/i,
  ],
  [
    "counter",
    /^(?:(?:posted|reposted|updated|published|active)\b.{0,40}\b(?:ago|today|yesterday|just now)|(?:just now|today|yesterday|(?:\d+|few|a|an) (?:minutes?|hours?|days?|weeks?|months?) ago)|(?:over |more than )?[\d,]+\+? (?:applicants?|applications?|people clicked apply|views?|followers|openings?|reviews?|ratings?)|be (?:an early|among the first).*applicants?|openings?: ?\d+|applicants?: ?[\d,]+\+?|(?:promoted|actively (?:hiring|reviewing|recruiting)|urgently hiring|early applicant|multiple candidates|responses managed off linkedin|no longer accepting applications)\b.*|\d(?:\.\d)? ?(?:★|stars?|out of 5).*|[\d,]+ (?:employees|on linkedin).*|.* \d+[\d,]*-[\d,]+ employees.*|see how you compare to.*|exclusive job seeker insights.*|get ai-powered advice.*|number of openings|hiring since.*|\d+ (?:opportunities posted|candidates hired)|activity on (?:site|internshala)|job (?:id|ref|reference|code)\b.*|req(?:uisition)? ?id\b.*|#li-\w+)$/i,
  ],
  ["counter", /\b(?:over|more than)? ?[\d,]+\+? (?:people clicked apply|applicants)\b/i],
  ["site", /^(?:©|copyright\b|all rights reserved)|\b(?:corporation|inc\.?|ltd\.?) ?© ?\d{4}|© ?\d{4}|^(?:looking for talent\?|recommended for you|explore collaborative articles|get job alerts.*|never miss a job.*|job seekers? guide|beware of (?:imposters|fraud).*naukri.*|disclaimer: this job.*)$/i],
  ["button", /^.{2,80} (?:logo|company page|profile photo)$/i],
];

/** From this heading on, the page lists other jobs. */
const OTHER_JOBS =
  /^(?:similar|related|recommended|more|other|suggested|featured|latest|matching) (?:jobs?|roles?|positions?|openings?|opportunities|internships?|vacancies)\b.{0,60}$|^(?:people also (?:viewed|searched|applied)|jobs? you (?:may|might) (?:also )?(?:like|be interested in)|set alert for similar jobs|more jobs (?:from|at|like|by)\b.*|other jobs (?:from|at|by|in)\b.*|you may also like|candidates also applied.*|trending jobs.*|explore more jobs.*)$/i;

/** ... until the real advert starts again. */
const ADVERT_AGAIN = /^(?:about the (?:job|role|position|company)|job (?:description|summary|details)|description|responsibilities|requirements|qualifications|what you(?:'|’)?ll do|about us|the role)\b/i;

export function removeNoise(lines: PlainLine[]): { kept: PlainLine[]; ignored: IgnoredLine[] } {
  const kept: PlainLine[] = [];
  const ignored: IgnoredLine[] = [];
  const seen = new Set<string>();
  let inOtherJobs = false;

  for (const line of lines) {
    const text = line.text.replace(/\s+/g, " ").trim();
    if (OTHER_JOBS.test(text)) {
      inOtherJobs = true;
      ignored.push({ text, reason: "similar" });
      continue;
    }
    if (inOtherJobs && ADVERT_AGAIN.test(text)) inOtherJobs = false;
    if (inOtherJobs) {
      ignored.push({ text, reason: "similar" });
      continue;
    }
    const reason = PATTERNS.find(([, pattern]) => pattern.test(text))?.[0];
    if (reason) {
      ignored.push({ text, reason });
      continue;
    }
    const key = text.toLowerCase();
    // Job sites repeat the title and the company a few times around the advert.
    if (seen.has(key) && text.length > 3) {
      ignored.push({ text, reason: "repeat" });
      continue;
    }
    seen.add(key);
    kept.push({ ...line, text });
  }
  return { kept, ignored };
}
