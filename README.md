# Overlap

You on one side, the job on the other. See where you meet.

Paste your résumé and a job advert. Overlap shows how well they fit, which line of your résumé proves each skill, what is missing, and what to learn first. It is free, it needs no account, and your texts stay in your browser.

**Live:** https://overlap-jobmatch.vercel.app

| Light | Dark |
| --- | --- |
| ![Two discs of ink, yellow for you and pink for the job, sharing 67 percent](docs/light.png) | ![The same discs glowing on a dark wine ground](docs/dark.png) |

## What it does

- **Match.** Two discs slide over each other until the area they share is exactly your match. Drag a missing skill into the overlap to see what it would change.
- **Proof.** Every skill you have comes with the line of your résumé that shows it. Every missing skill comes with the line of the advert that asks for it.
- **Say it their way.** The advert says "PostgreSQL", you wrote "Postgres". You get the line with their word in it.
- **Learning plan.** Choose your hours per week. You get a calendar, something to build for each skill and free courses. Save it as a calendar file or as Markdown, or print it.
- **Compare up to five jobs.** See which one fits best, and which skill helps with most of them.
- **Check this first.** Overlap points at lines that people should check before they apply, for example a request for a fee, and explains why.
- **With your own AI key (optional):** a cover letter draft and a plan built on your own projects.

## How the number is made

| Part | Points |
| --- | --- |
| Must-have skills | 55 |
| Experience | 20 |
| Nice-to-haves | 10 |
| Similar work | 10 |
| Education and conditions | 5 |

- When an advert does not mention a part, its points go to the other parts.
- A skill you used in a job or project counts in full. In a certificate it counts 80%, in a list only 60%.
- A related skill counts partly, and the page says why. Vue helps with React.
- Skills that the advert repeats, puts first or names in the title weigh more.
- When a job asks for many more years than you have, points above a limit count only a fifth. The page shows how many were held back.

The number is an estimate made by rules, not a prediction. Many people get jobs without meeting every line.

## Privacy

Everything runs in your browser. The texts are kept in the open tab and are gone when you close it. Only the AI extras send anything: when you connect a key and press a button, your résumé and the advert go straight from your browser to the provider you chose. The key never reaches our server. There are no cookies and no analytics.

## Run it on your computer

1. Install [Node.js](https://nodejs.org) 22 or newer, then pnpm with `npm install -g pnpm`.
2. Get the code: `git clone https://github.com/Fhiroj93/overlap-jobmatch.git`
3. Open the folder: `cd overlap-jobmatch`
4. Install what it needs: `pnpm install`
5. Start it with `pnpm dev`, then open http://localhost:3000

You need no environment variables.

Other commands: `pnpm check` runs the linter, the types, the unit tests and the build. `pnpm e2e` runs the browser tests after a build. `node scripts/check-links.mjs` visits every course link.

## Put your own copy online

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/Fhiroj93/overlap-jobmatch)

Change the name and the links in `src/config/site.ts` first.

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/lib/advert` | Reads an advert: skills, years, conditions, things to check |
| `src/lib/match` | Finds proof in the résumé and makes the score |
| `src/lib/overlap`, `src/lib/motion` | The geometry of the discs, the ink and the labels that move |
| `src/lib/plan`, `src/lib/compare` | The learning plan and the order of up to five jobs |
| `src/data` | Skills, courses, questions and samples, one line each |
| `src/components` | What you see |
| `tests`, `e2e` | Unit tests and browser tests |

## Good first contributions

- Add a skill with two free courses in `src/data/learning`. It is one line.
- Add two interview questions for a skill in `src/data/questions.ts`.
- Paste an advert that Overlap reads wrongly into a new issue, without names or phone numbers.

See [CONTRIBUTING.md](CONTRIBUTING.md) and [ROADMAP.md](ROADMAP.md).

## Licence and author

[MIT](LICENSE). Made by Fhiroj Shaik: [GitHub](https://github.com/Fhiroj93), [free AI courses](https://learn-with-fhiroj-courses.netlify.app/), [YouTube](https://www.youtube.com/@lwf_123f), [Instagram](https://www.instagram.com/learn.with.fhiroj/), [email](mailto:fhirojshaik231@gmail.com).

The Gabarito typeface is used under the [Open Font License](assets/gabarito-licence.txt).
