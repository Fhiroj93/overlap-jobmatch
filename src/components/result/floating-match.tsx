"use client";

import { useEffect, useState } from "react";
import { MiniOverlap } from "@/components/shell/mini-overlap";
import type { Match } from "@/lib/session/match";

/** While the large discs are off the screen, a small copy shows what every switch does to the match. */
export function FloatingMatch({ match }: { match: Match }) {
  const [away, setAway] = useState(false);

  useEffect(() => {
    const stage = document.querySelector("[data-screen]");
    if (!stage) return;
    const watcher = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting));
    watcher.observe(stage);
    return () => watcher.disconnect();
  }, []);

  return (
    <a href="#match" className="floating" data-away={away || undefined} inert={!away} aria-label={`Your match is ${match.score.total}. Back to the discs`} onClick={() => window.scrollTo({ top: 0 })}>
      <MiniOverlap fraction={match.score.exact / 100} className="floating-discs" />
      <b key={match.score.total}>{match.score.total}</b>
    </a>
  );
}
