/**
 * Visits every address in src/data and reports the ones that do not work.
 *
 *   node scripts/check-links.mjs                 check everything
 *   node scripts/check-links.mjs react.dev       check only addresses that contain this text
 *   node scripts/check-links.mjs --all           also list the good ones with the title of the page
 *
 * Some sites refuse scripts (403, 429). They are listed as "open by hand", because they may work fine in a browser.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const AT_ONCE = 16;
const TIME_LIMIT_MS = 40_000;
const TRIES = 3;
const DATA = path.resolve(import.meta.dirname, "../src/data");
const HEADERS = { "user-agent": "Mozilla/5.0 (compatible; link-check/1.0)", accept: "text/html,application/xhtml+xml,*/*;q=0.8", "accept-language": "en" };

const args = process.argv.slice(2);
const showAll = args.includes("--all");
const filter = args.find((arg) => !arg.startsWith("--")) ?? "";

/** Address -> the names it is used under. */
function collect() {
  const found = new Map();
  for (const file of readdirSync(DATA, { recursive: true })) {
    if (!String(file).endsWith(".ts")) continue;
    const text = readFileSync(path.join(DATA, String(file)), "utf8");
    for (const match of text.matchAll(/\["((?:[^"\\]|\\.)*)", "(https?:\/\/[^"]+)"\]/g)) {
      if (match[2].includes(filter)) found.set(match[2], [...(found.get(match[2]) ?? []), match[1]]);
    }
  }
  return found;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const titleOf = (html) => html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1].replace(/\s+/g, " ").trim().slice(0, 90) ?? "";

async function visit(url) {
  let last = "";
  for (let attempt = 1; attempt <= TRIES; attempt++) {
    try {
      const response = await fetch(url, { headers: HEADERS, redirect: "follow", signal: AbortSignal.timeout(TIME_LIMIT_MS) });
      const title = titleOf(await response.text().catch(() => ""));
      if ([401, 403, 405, 406, 418, 429, 999, 503].includes(response.status)) return { kind: "blocked", detail: String(response.status), final: response.url, title };
      if (!response.ok) return { kind: "dead", detail: String(response.status), final: response.url, title };
      if (/\b(?:404|not found|page (?:doesn|does not|isn))/i.test(title)) return { kind: "dead", detail: "the page says it was not found", final: response.url, title };
      return { kind: "ok", detail: String(response.status), final: response.url, title };
    } catch (error) {
      const code = error.cause?.code ?? error.name;
      if (code === "ENOTFOUND") return { kind: "dead", detail: "no such site" };
      last = String(code);
      await wait(1000 * attempt);
    }
  }
  return { kind: "slow", detail: last };
}

const links = collect();
const queue = [...links.keys()];
const results = new Map();
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    for (let url = queue.shift(); url; url = queue.shift()) results.set(url, await visit(url));
  }),
);

const plain = (url) => url.replace(/^https?:\/\/(?:www\.)?/, "").replace(/\/$/, "");
const print = (heading, wanted) => {
  const list = [...results].filter(([, result]) => wanted(result));
  if (list.length) console.log(`\n${heading} (${list.length})`);
  for (const [url, result] of list) console.log(`  ${url}  [${result.detail}] ${plain(result.final ?? url) === plain(url) ? "" : `-> ${result.final} `}${result.title ? `"${result.title}"` : ""} (${links.get(url)[0]})`);
  return list.length;
};

const dead = print("Dead, please replace", (result) => result.kind === "dead");
print("Open by hand, the site refuses scripts", (result) => result.kind === "blocked");
print("No answer, try again later", (result) => result.kind === "slow");
if (showAll) print("Working", (result) => result.kind === "ok");
console.log(`\n${links.size} addresses, ${dead} dead.`);
process.exitCode = dead ? 1 : 0;
