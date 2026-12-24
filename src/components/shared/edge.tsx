interface EdgeProps {
  /**
   * cross  two discs meet at the border, and their lens opens while it passes the screen
   * rise   the disc of this section comes up into the one above
   * sink   the disc of the section above hangs down into this one
   */
  kind: "cross" | "rise" | "sink";
  /** The ink of the disc. A crossing is always orange. */
  ink?: "you" | "job" | "both" | "wine";
}

const SHAPES = { cross: "M0 10Q50-10 100 10Q50 30 0 10Z", rise: "M0 20Q50-20 100 20Z", sink: "M0 0Q50 40 100 0Z" } as const;

/** Sections are large discs, so the border between two of them is never a straight line. It is drawn by the lower section. */
export function Edge({ kind, ink = "both" }: EdgeProps) {
  return (
    <div className="edge" data-kind={kind} aria-hidden>
      <svg viewBox="0 0 100 20" preserveAspectRatio="none" focusable="false">
        <path d={SHAPES[kind]} fill={kind === "cross" ? "var(--ink-both)" : `var(--fill-${ink})`} />
      </svg>
    </div>
  );
}
