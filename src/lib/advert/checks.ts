import { LARGE_COMPANIES } from "@/data/large-companies";
import { sentencesOf } from "./lines";
import type { Advert, AdvertCheck } from "./types";

/**
 * Fake jobs target people who are looking for their first one. These rules point at things that are worth a check.
 * They never say that an advert is fake: small, honest employers sometimes do one of these things too.
 */

const HELP = "If you are in India and already paid someone, call 1930 or go to cybercrime.gov.in today.";

const MONEY_WORD = "(?:fees?|charges?|deposits?|payment|amount)";
const PAYMENT = new RegExp(
  `\\b(?:registration|security|joining|processing|training|application|enrol?l?ment|verification|documentation|laptop|uniform|id card|kit|interview|refundable|onboarding)\\s+(?:\\w+\\s+)?${MONEY_WORD}\\b|\\bpay\\s+(?:a |an |the |only |just )*(?:small |one[- ]time |refundable )*(?:₹|rs\\.?|inr|\\$|fee|deposit|amount)|\\b${MONEY_WORD}\\s+(?:of |is |: ?)?(?:only )?(?:₹|rs\\.?|inr)\\s*\\d`,
  "i",
);
const NO_PAYMENT = new RegExp(`\\b(?:no|not|never|without|don['’]?t|doesn['’]?t|won['’]?t|zero|nil|free of)\\b[^.!?]{0,60}\\b(?:${MONEY_WORD}|money|pay)\\b|\\b${MONEY_WORD}\\b[^.!?]{0,24}\\b(?:not|never|nil|free)\\b|\\b(?:beware|report)\\b`, "i");
/** Handling money can be the job itself. */
const MONEY_IS_THE_JOB = /\b(?:collect(?:ing|ion)?|process(?:ing)? (?:of )?(?:student|patient|vendor|client|customer)|reconcil|record(?:ing)?|(?:handl|manag)(?:e|ing) (?:\w+ ){0,2}(?:fees|cash|payments)|(?:fees|payments) (?:for|from) (?:our |the )?(?:schools|students|clients|customers|patients|users))\b/i;

const PRIVATE_PAPERS = /\b(?:send|share|submit|provide|upload|whatsapp|mail|email|give|forward|required?|your)\b[^.!?\n]{0,70}\b(aadhaa?r(?: card)?|pan card|bank (?:account )?(?:details|number|passbook)|bank details|account number|cancelled cheque|debit card|credit card|atm card|otp|upi pin)\b/i;
const BANK = /\b(?:bank|account number|cheque|debit|credit|atm|otp|upi)\b/i;

const FREE_MAIL = /\b[\w.+-]+@(?:gmail|yahoo|ymail|outlook|hotmail|live|rediffmail|icloud|proton|protonmail|aol)\.[a-z.]{2,8}\b/i;
const ANY_MAIL = /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/i;
const CHAT = /\b(?:whats ?app|telegram)\b/i;
const CHAT_CONTACT = /\b(?:send|contact|message|msg|cv|resume|résumé|apply|details|call|ping|text|join|dm)\b/i;

const SIMPLE_WORK = /\b(?:data entry|form filling|copy[- ]?paste|typing work|captcha|ad posting|like (?:youtube )?videos|watch(?:ing)? videos|sms sending|survey filling|online task|home based (?:job|work)|packing (?:job|work))\b/i;
const NO_SKILL = /\bno (?:experience|interview|skills?|qualification)|\banyone can (?:apply|do)|\b(?:students|housewives|retired)\b/i;
const FAST_MONEY = /\bearn\b[^.!?\n]{0,30}(?:₹|rs\.?|inr|\$)\s*[\d,]+[^.!?\n]{0,24}\b(?:per|a|every|\/)\s*(?:day|hour|week)\b|\bdaily (?:payout|payment|income)\b/i;

const UNPAID = /\bunpaid\b(?! leaves?)|\bno (?:stipend|salary|pay)\b|\b(?:stipend|salary)\s*[:–-]?\s*(?:none|nil|unpaid|not (?:provided|paid|offered))|\bcommission[- ](?:only|based only)|\bonly (?:on )?commission|\bperformance[- ]based (?:stipend|salary|pay)\b|\bwithout (?:a )?(?:stipend|salary|pay)\b/i;
const GUARANTEE = /\b100 ?% (?:job|placement|selection|joining|guarantee)|\b(?:job|placement|selection|income) guarantee|\bguaranteed (?:job|placement|selection|income|offer)|\bno interview\b|\bwithout (?:any )?interview\b|\bdirect (?:joining|selection)\b|\binstant (?:offer|joining)|\blimited seats\b|\boffer closes today\b/i;
const AGREEMENT = /\b(?:service|employment|training|surety) (?:bond|agreement)\b|\bbond\s*(?:of|period|amount|applicable|:)|\b\d(?:\.\d)?[- ]*(?:years?|yrs?)[^.\n]{0,16}\b(?:bond|agreement)\b|\boriginal (?:certificates?|documents?|mark ?sheets?)\b/i;

const clean = (text: string) => text.replace(/\s+/g, " ").trim().slice(0, 180);

export function checkAdvert(advert: Omit<Advert, "checks">): AdvertCheck[] {
  const sentences = advert.text.split(/\n+/).flatMap(sentencesOf).map((sentence) => sentence.trim());
  const find = (pattern: RegExp, except?: RegExp) => {
    const hit = sentences.find((sentence) => pattern.test(sentence) && !(except?.test(sentence) ?? false));
    return hit ? clean(hit) : undefined;
  };
  const checks: AdvertCheck[] = [];

  const payment = find(PAYMENT, new RegExp(`${NO_PAYMENT.source}|${MONEY_IS_THE_JOB.source}`, "i"));
  if (payment) {
    checks.push({
      id: "payment",
      title: "It asks you to pay",
      why: "Real employers pay you. They do not charge for registration, training, a laptop or an interview, not even a fee they promise to return.",
      action: `Do not send money. Look up the company yourself and call the number on its own website. ${HELP}`,
      quote: payment,
      weight: 3,
    });
  }

  const papers = find(PRIVATE_PAPERS, /\b(?:never|do not|don['’]t|will not)\b/i);
  if (papers) {
    const bank = BANK.test(papers);
    checks.push({
      id: "documents",
      title: bank ? "It asks for bank details early" : "It asks for identity papers early",
      why: "An employer needs these after you accept an offer, not when you apply. In the wrong hands they can be used to open accounts or loans in your name.",
      action: "Ask why they need it now, and wait until you have a written offer from an address you have checked. Never share an OTP or a PIN.",
      quote: papers,
      weight: bank ? 3 : 2,
    });
  }

  const freeMail = advert.text.match(FREE_MAIL)?.[0];
  if (freeMail) {
    const borrowed = LARGE_COMPANIES.find((name) => new RegExp(`(?:^|[^a-z])${name.replace(/ /g, "\\s*")}(?:[^a-z]|$)`, "i").test(`${freeMail.split("@")[0]} ${advert.company ?? ""}`));
    checks.push({
      id: "personal-email",
      title: borrowed ? `A free email address with the name ${borrowed}` : "The contact is a free email address",
      why: borrowed
        ? "Anyone can create such an address. A company of this size writes from its own domain."
        : "Anyone can create such an address in a minute. Some small shops do use one, so this alone proves nothing.",
      action: borrowed ? "Find the job on the company's own careers page. If it is not there, do not reply." : "Search for the company, and check that its website or map entry shows the same contact.",
      quote: freeMail,
      weight: borrowed ? 3 : 1,
    });
  }

  const chat = sentences.find((sentence) => CHAT.test(sentence) && CHAT_CONTACT.test(sentence));
  const otherContact = advert.text.replace(FREE_MAIL, "").match(ANY_MAIL) ?? advert.text.match(/https?:\/\/(?!wa\.me|t\.me)/i);
  if (chat && !otherContact) {
    checks.push({
      id: "chat-only",
      title: "Contact is only by chat app",
      why: "Chat accounts are easy to create and easy to delete, so there is no way to know who is writing.",
      action: "Ask for the company name, an email from its own domain and a video or office interview.",
      quote: clean(chat),
      weight: 2,
    });
  }

  const simple = find(SIMPLE_WORK) !== undefined;
  const monthly = advert.pay?.monthlyRupees ?? 0;
  const fast = find(FAST_MONEY);
  if ((simple && NO_SKILL.test(advert.text) && monthly >= 20_000) || (fast && (simple || NO_SKILL.test(advert.text)))) {
    const quote = fast ?? sentences.find((sentence) => advert.pay && sentence.includes(advert.pay.text.split(" ")[1] ?? advert.pay.text));
    checks.push({
      id: "pay",
      title: "The pay is high for what they ask",
      why: "Simple work with no experience and no interview usually pays much less. A high number is the most common way to make people hurry.",
      action: "Compare with similar jobs on two other sites before you answer.",
      quote: quote ? clean(quote) : undefined,
      weight: 2,
    });
  }

  const guarantee = find(GUARANTEE);
  if (guarantee) {
    checks.push({
      id: "guarantee",
      title: "It promises the job or pushes you to hurry",
      why: "Nobody can promise a job before they have met you. Pressure is there so that you do not stop and check.",
      action: "Take a day. A real job is still there tomorrow.",
      quote: guarantee,
      weight: 2,
    });
  }

  const unpaid = find(UNPAID, /\bnot unpaid\b/i);
  if (unpaid) {
    checks.push({
      id: "unpaid",
      title: "The work may not be paid",
      why: "Unpaid work can teach you something, but it should be short, and the learning should be for you, not only free work for them.",
      action: "Ask what you will learn, who will guide you, how many hours it is and when it ends. Compare it with paid internships first.",
      quote: unpaid,
      weight: 1,
    });
  }

  const agreement = find(AGREEMENT);
  if (agreement) {
    const originals = /\boriginal\b/i.test(agreement);
    checks.push({
      id: "agreement",
      title: originals ? "They want to keep your original papers" : "You may have to sign a bond",
      why: originals
        ? "If someone else holds your certificates, leaving the job becomes hard."
        : "A bond or service agreement can mean that you pay money if you leave early.",
      action: originals ? "Offer copies. Show the originals, but take them home again." : "Ask for the full text before you accept. Look for the amount, the length and what happens if they let you go.",
      quote: agreement,
      weight: 2,
    });
  }

  if (!advert.company && advert.wordCount >= 15) {
    checks.push({
      id: "no-company",
      title: "No company name",
      why: "We could not find who the employer is. Recruiting agencies sometimes leave it out on purpose, but you should know it before you share your details.",
      action: "Ask which company it is and where the office is. Then look it up yourself.",
      weight: checks.length ? 2 : 1,
    });
  }

  if (advert.detail !== "good" && !advert.otherLanguage) {
    checks.push({
      id: "vague",
      title: "It says very little about the work",
      why: "With so few details nobody can tell if it suits you, and we can only give a rough number.",
      action: "Ask what a normal day looks like, which skills matter most, the pay and who you would report to.",
      weight: 1,
    });
  }

  return checks.sort((a, b) => b.weight - a.weight);
}
