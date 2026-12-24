import { useId } from "react";
import { lensPath, pairFor } from "@/lib/overlap/geometry";

interface MiniOverlapProps {
  /** The match, 0 to 1. */
  fraction: number;
  radius?: number;
  className?: string;
}

/** The two discs as a small still picture: the logo, the weeks of the plan, the page that does not exist. */
export function MiniOverlap({ fraction, radius = 20, className }: MiniOverlapProps) {
  const pair = pairFor(fraction, { x: 0, y: 0 }, radius, 0);
  const width = pair.job.x + radius;
  return (
    <svg viewBox={`${-width} ${-radius} ${width * 2} ${radius * 2}`} className={className} aria-hidden focusable="false">
      <circle cx={pair.you.x} r={radius} fill="var(--ink-you)" />
      <circle cx={pair.job.x} r={radius} fill="var(--ink-job)" />
      <path d={lensPath(pair)} fill="var(--ink-both)" />
    </svg>
  );
}

/** Two discs that can trade places. In the middle of the move they are one orange disc, like an eclipse. */
export function EclipseDiscs({ dark }: { dark: boolean }) {
  const id = useId();
  const shift = dark ? 1 : -1;
  const [you, job] = [{ transform: `translateX(${shift * 6}px)` }, { transform: `translateX(${shift * -6}px)` }];
  return (
    <svg viewBox="-19 -12 38 24" className="eclipse" aria-hidden focusable="false">
      <defs>
        <clipPath id={id}>
          <circle r="11" className="eclipse-disc" style={you} />
        </clipPath>
      </defs>
      <circle r="11" className="eclipse-disc" style={job} fill="var(--ink-job)" />
      <circle r="11" className="eclipse-disc" style={you} fill="var(--ink-you)" />
      <g clipPath={`url(#${id})`}>
        <circle r="11" className="eclipse-disc" style={job} fill="var(--ink-both)" />
      </g>
    </svg>
  );
}
