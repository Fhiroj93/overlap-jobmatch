export type GoStep = "sample" | "need-job" | "need-resume" | "match" | "compare";

const TEXT: Record<Exclude<GoStep, "compare">, [string, string]> = {
  sample: ["Try a", "sample"],
  "need-job": ["Now add", "the job"],
  "need-resume": ["Now add", "your résumé"],
  match: ["See where", "you meet"],
};

/** The one big button. It sits in the lens, and two discs of ink look out from behind it. */
export function GoButton({ step, jobs, onPress }: { step: GoStep; jobs: number; onPress(): void }) {
  const [first, second] = step === "compare" ? ["Compare", `${jobs} jobs`] : TEXT[step];
  return (
    <button type="button" className="go" data-go data-step={step} onClick={onPress}>
      <span className="go-text">
        {first} <br />
        {second}
      </span>
    </button>
  );
}
