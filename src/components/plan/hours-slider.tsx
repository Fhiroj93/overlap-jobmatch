import type { CSSProperties } from "react";
import { plural } from "@/lib/text/words";

export const HOURS = { min: 2, max: 30, start: 8 } as const;

/** How much time there is in a week. The handle is a disc of ink with the number in it. */
export function HoursSlider({ hours, onChange }: { hours: number; onChange(hours: number): void }) {
  const share = (hours - HOURS.min) / (HOURS.max - HOURS.min);
  return (
    <label className="hours" style={{ "--share": share } as CSSProperties}>
      <span className="hours-label">How many hours do you have in a week?</span>
      <span className="hours-track">
        <input type="range" min={HOURS.min} max={HOURS.max} step={1} value={hours} aria-valuetext={plural(hours, "hour")} onChange={(event) => onChange(Number(event.target.value))} />
        <span className="hours-handle" aria-hidden>
          {hours}
        </span>
      </span>
    </label>
  );
}
