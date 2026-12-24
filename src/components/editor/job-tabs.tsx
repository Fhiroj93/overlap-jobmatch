import { actions, MAX_JOBS, type JobText } from "@/lib/session/store";

interface JobTabsProps {
  jobs: JobText[];
  active: string;
  /** The title we read in each advert. */
  names: (string | undefined)[];
}

const short = (name: string) => (name.length > 22 ? `${name.slice(0, 21).trimEnd()}…` : name);

/** Up to five adverts, like dividers in a folder. */
export function JobTabs({ jobs, active, names }: JobTabsProps) {
  const single = jobs.length === 1;
  return (
    <div className="tabs">
      {single
        ? null
        : jobs.map((job, index) => (
            <div key={job.id} className="tab" data-active={job.id === active || undefined}>
              <button type="button" className="tab-open" aria-pressed={job.id === active} onClick={() => actions.open(job.id)}>
                <span className="tab-number">{index + 1}</span>
                <span className="tab-name">{names[index] ? short(names[index]) : "Empty"}</span>
              </button>
              {job.id === active ? (
                <button type="button" className="tab-close" aria-label={`Remove job ${index + 1}`} onClick={() => actions.removeJob(job.id)}>
                  <svg viewBox="0 0 14 14" width="13" height="13" aria-hidden>
                    <path d="M2 2 12 12M12 2 2 12" stroke="currentColor" strokeWidth="2.6" />
                  </svg>
                </button>
              ) : null}
            </div>
          ))}
      {jobs.length < MAX_JOBS ? (
        <button type="button" className="tab-add" onClick={actions.addEmptyJob}>
          <span aria-hidden>+ </span>
          {single ? (
            <>
              <span className="tab-long">Compare with another job</span>
              <span className="tab-short">Add a job</span>
            </>
          ) : (
            "Add a job"
          )}
        </button>
      ) : null}
    </div>
  );
}
