"use client";

import { useRouter } from "next/navigation";
import { lazy, Suspense, useDeferredValue, useEffect, useRef, useState, type ReactNode } from "react";
import { SAMPLE_ADVERTS, SAMPLE_RESUME } from "@/data/samples";
import { matchOf } from "@/lib/session/match";
import { actions } from "@/lib/session/store";
import { goTo, useHash, useSession } from "@/lib/session/use-session";
import { Editor } from "./editor/editor";
import type { GoStep } from "./editor/go-button";
import { fieldId } from "./editor/paper";
import { MatchScreen } from "./stage/match-screen";
import { Stage, type StageHandle } from "./stage/stage";

const loadResult = () => import("./result/result");
const Result = lazy(loadResult);

/** Parts of the result have their own address. While one of them is open, the discs stay. */
const RESULT_PARTS = new Set(["match", "bring", "want", "check", "meet", "talk", "more"]);

/** The tool. `children` is the rest of the first page, and a result takes its place. */
export function Overlap({ children }: { children: ReactNode }) {
  const session = useSession();
  const read = useDeferredValue(session);
  const router = useRouter();
  const hash = useHash();
  const stage = useRef<StageHandle>(null);
  const match = matchOf(read, read.active);
  const view = RESULT_PARTS.has(hash) && match ? "match" : "edit";
  const [lastView, setLastView] = useState<"edit" | "match">("edit");

  // The editor stays for the length of the big move, because its papers are part of the picture.
  useEffect(() => {
    const timer = setTimeout(() => setLastView(view), view === "match" ? 1150 : 0);
    return () => clearTimeout(timer);
  }, [view]);

  // The long result is fetched while the visitor is still busy with the texts.
  useEffect(() => {
    const timer = setTimeout(() => void loadResult().catch(() => undefined), 2500);
    return () => clearTimeout(timer);
  }, []);

  function go(step: GoStep) {
    if (step === "need-job" || step === "need-resume") return document.getElementById(fieldId(step === "need-job" ? "job" : "you"))?.focus();
    if (step === "compare") return router.push("/compare");
    if (step === "sample") actions.load(SAMPLE_RESUME, SAMPLE_ADVERTS.slice(0, 1));
    window.scrollTo({ top: 0, behavior: "instant" });
    goTo("match");
  }

  return (
    <>
      <Stage
        handle={stage}
        view={view}
        fraction={match ? match.score.exact / 100 : 0}
        onCarry={(id, zone) => match?.set(id, zone === "both")}
        screen={(room) => (view === "match" && match ? <MatchScreen match={match} sample={session.sample} room={room} onEdit={() => goTo("")} /> : null)}
      >
        {view === "edit" || lastView === "edit" ? (
          <Editor session={session} read={read} leaving={view === "match"} onGo={go} onFocusSide={(side) => stage.current?.leanTo(side === "you" ? 1 : side === "job" ? -1 : 0)} />
        ) : null}
      </Stage>
      {view === "match" && match ? (
        <Suspense fallback={<div className="result-wait" />}>
          <Result match={match} />
        </Suspense>
      ) : (
        children
      )}
    </>
  );
}
