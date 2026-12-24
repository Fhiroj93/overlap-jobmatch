"use client";

import { useEffect, useState, type ReactNode } from "react";

interface CopyButtonProps {
  /** Asked for only when the button is pressed, because some texts take time to write. */
  text: string | (() => string);
  children: ReactNode;
  quiet?: boolean;
}

/** Two sheets slide over each other when the text has been copied. */
export function CopyButton({ text, children, quiet }: CopyButtonProps) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2200);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(typeof text === "string" ? text : text());
      setState("done");
    } catch {
      setState("failed");
    }
  }

  return (
    <button type="button" className="button copy" data-kind={quiet ? "quiet" : undefined} data-state={state} onClick={() => void copy()}>
      <span className="copy-sheets" aria-hidden />
      <span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Copying is blocked, select the text" : children}</span>
    </button>
  );
}
