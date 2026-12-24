"use client";

import { useEffectEvent, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import type { Zone } from "@/lib/motion/label-physics";
import { MatchStage } from "@/lib/motion/match-stage";
import type { Box } from "@/lib/overlap/poses";

export interface DiscRoom {
  box: Box;
  axis: number;
}

interface StageProps {
  view: "edit" | "match";
  /** The match, 0 to 1. In the editor: how much the unfinished texts already share. */
  fraction: number;
  /** Gives the parent a way to move the lens without drawing the page again. */
  handle?: Ref<StageHandle>;
  onCarry(id: string, zone: Zone, done: boolean): void;
  /** Drawn inside the part that stays on the screen. */
  screen(room: DiscRoom | null): ReactNode;
  children: ReactNode;
}

export interface StageHandle {
  /** The side in use gets a little more room: 1 is the résumé, -1 is the job, 0 is neither. */
  leanTo(side: number): void;
}

/** The place where the two discs live. React draws the elements, MatchStage moves them. */
export function Stage({ view, fraction, handle, onCarry, screen, children }: StageProps) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<MatchStage | null>(null);
  const [room, setRoom] = useState<DiscRoom | null>(null);
  const carry = useEffectEvent(onCarry);

  useImperativeHandle(handle, () => ({ leanTo: (side) => stage.current?.leanTo(side) }), []);

  useLayoutEffect(() => {
    if (!root.current) return;
    const made = new MatchStage(root.current, { onCarry: (id, zone, done) => carry(id, zone, done), onRoom: (box, axis) => setRoom({ box, axis }) });
    stage.current = made;
    return () => {
      made.destroy();
      stage.current = null;
    };
  }, []);

  // After every render, because labels can appear, leave or change sides for many reasons. It costs little when nothing changed.
  // Before the browser paints, so that no element is seen in the wrong place.
  useLayoutEffect(() => {
    if (view === "match") stage.current?.match(fraction);
    else stage.current?.edit(fraction);
  });

  return (
    <section ref={root} id="match" className="stage" data-view={view}>
      <div className="stage-screen" data-screen>
        <canvas aria-hidden />
        <div className="disc-box" data-disc-box />
        {screen(room)}
      </div>
      {children}
    </section>
  );
}
