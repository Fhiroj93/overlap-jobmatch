import type { Change } from "@/lib/match/what-if";

export const MAX_JOBS = 5;

export interface JobText {
  id: string;
  text: string;
}

/** Sets cannot be written to storage, so a "what if" is kept as plain lists. */
export interface SavedChange {
  learned: string[];
  dropped: string[];
  years?: number;
}

/** Everything the visitor has put in. It lives in this tab and is never sent anywhere. */
export interface Session {
  resume: string;
  /** Name of the file the résumé was read from. */
  resumeFile: string | null;
  jobs: JobText[];
  /** The job that is open now. */
  active: string;
  changes: Record<string, SavedChange>;
  /** True while the texts are our made-up sample. */
  sample: boolean;
}

const KEY = "overlap";
const FIRST: JobText = { id: "job-1", text: "" };
export const EMPTY: Session = { resume: "", resumeFile: null, jobs: [FIRST], active: FIRST.id, changes: {}, sample: false };

let session: Session = EMPTY;
let restored = false;
let saving: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

/** What was saved could be from an older version of this site, so every field is checked. */
export function readSaved(json: string | null): Session | null {
  if (!json) return null;
  try {
    const saved = JSON.parse(json) as Partial<Session>;
    const jobs = Array.isArray(saved.jobs) ? saved.jobs.filter((job) => typeof job?.id === "string" && typeof job.text === "string").slice(0, MAX_JOBS) : [];
    if (typeof saved.resume !== "string" || !jobs.length) return null;
    const changes = Object.fromEntries(
      Object.entries(saved.changes ?? {}).filter(([id, change]) => jobs.some((job) => job.id === id) && Array.isArray(change?.learned) && Array.isArray(change.dropped)),
    );
    return {
      resume: saved.resume,
      resumeFile: typeof saved.resumeFile === "string" ? saved.resumeFile : null,
      jobs,
      active: jobs.some((job) => job.id === saved.active) ? (saved.active as string) : jobs[0].id,
      changes,
      sample: saved.sample === true,
    };
  } catch {
    return null;
  }
}

function restore(): void {
  if (restored) return;
  restored = true;
  try {
    session = readSaved(sessionStorage.getItem(KEY)) ?? session;
  } catch {
    // Storage can be blocked. Then a reload starts empty, and nothing else changes.
  }
}

function save(): void {
  clearTimeout(saving);
  saving = setTimeout(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(session));
    } catch {
      // Storage is full or blocked. The page keeps working from memory.
    }
  }, 250);
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function current(): Session {
  restore();
  return session;
}

export function change(next: (session: Session) => Partial<Session>): void {
  session = { ...current(), ...next(session) };
  save();
  for (const listener of listeners) listener();
}

let counter = 0;
export const newJob = (text = ""): JobText => ({ id: `job-${Date.now().toString(36)}-${counter++}`, text });

export const actions = {
  setResume: (resume: string, resumeFile: string | null = null) => change(() => ({ resume, resumeFile, sample: false, changes: {} })),
  setJob: (id: string, text: string) =>
    change(({ jobs, changes }) => ({ jobs: jobs.map((job) => (job.id === id ? { ...job, text } : job)), changes: { ...changes, [id]: { learned: [], dropped: [] } }, sample: false })),
  /** Opens an empty sheet for one more advert. If there already is an empty one, that one is used. */
  addEmptyJob: () =>
    change(({ jobs }) => {
      const empty = jobs.find((job) => !job.text.trim()) ?? (jobs.length < MAX_JOBS ? newJob() : undefined);
      if (!empty) return {};
      return { jobs: jobs.includes(empty) ? jobs : [...jobs, empty], active: empty.id };
    }),
  /** One paste with several jobs in it becomes one sheet per job. */
  replaceJob: (id: string, texts: string[]) =>
    change(({ jobs }) => {
      const others = jobs.filter((job) => job.id !== id && job.text.trim());
      const made = texts.slice(0, MAX_JOBS - others.length).map((text) => newJob(text));
      return made.length ? { jobs: [...others, ...made], active: made[0].id, sample: false } : {};
    }),
  removeJob: (id: string) =>
    change(({ jobs, active }) => {
      const at = jobs.findIndex((job) => job.id === id);
      const rest = jobs.filter((job) => job.id !== id);
      const left = rest.length ? rest : [newJob()];
      return { jobs: left, active: active === id ? left[Math.min(at, left.length - 1)].id : active };
    }),
  open: (active: string) => change(() => ({ active })),
  load: (resume: string, texts: string[]) => {
    const jobs = texts.slice(0, MAX_JOBS).map((text) => newJob(text));
    change(() => ({ resume, resumeFile: null, jobs, active: jobs[0].id, changes: {}, sample: true }));
  },
  swap: () => change(({ resume, jobs, active }) => ({ resume: jobs.find((job) => job.id === active)?.text ?? "", resumeFile: null, jobs: jobs.map((job) => (job.id === active ? { ...job, text: resume } : job)), changes: {} })),
  clear: () => change(() => ({ ...EMPTY, jobs: [newJob()] })),
  setChange: (id: string, next: Change) =>
    change(({ changes }) => ({ changes: { ...changes, [id]: { learned: [...next.learned], dropped: [...next.dropped], ...(next.years === undefined ? {} : { years: next.years }) } } })),
};
