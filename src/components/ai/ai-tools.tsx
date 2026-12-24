"use client";

import { useEffect, useRef, useState } from "react";
import { CopyButton } from "@/components/shared/copy-button";
import { PROVIDERS } from "@/lib/ai/providers";
import { useAiConnect } from "@/lib/ai/session";
import { toAiError, type AiConfig, type AiError } from "@/lib/ai/types";
import { AI_TASKS, promptFor, type AiTask } from "@/lib/ai-tasks";
import type { Comparison } from "@/lib/match/score";
import { ConnectPanel } from "./connect-panel";

function AiWriter({ task, config, comparison, hours }: { task: AiTask; config: AiConfig; comparison: Comparison; hours: number }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AiError | null>(null);
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  async function write() {
    const controller = new AbortController();
    request.current = controller;
    const before = text;
    setBusy(true);
    setError(null);
    try {
      const { generateText } = await import("@/lib/ai/client");
      const result = await generateText(config, {
        system: task.system,
        messages: [{ role: "user", content: promptFor(task, comparison, hours) }],
        signal: controller.signal,
        onText: setText,
      });
      setText(result.text);
    } catch (caught) {
      const failure = toAiError(caught);
      // A stopped or failed attempt never costs the visitor the text they had.
      if (before) setText(before);
      if (failure.kind !== "cancelled") setError(failure);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="writer">
      <h3 className="writer-title">{task.title}</h3>
      <p>{task.about}</p>
      <p className="writer-actions">
        {busy ? (
          <button type="button" className="button" onClick={() => request.current?.abort()}>
            Stop
          </button>
        ) : (
          <button type="button" className="button" onClick={() => void write()}>
            {text ? "Write it again" : task.action}
          </button>
        )}
        {text && !busy ? <CopyButton text={text}>Copy the text</CopyButton> : null}
        <span role="status">{busy ? `${PROVIDERS[config.provider].label} is writing, ${text.split(/\s+/).filter(Boolean).length} words so far` : ""}</span>
      </p>
      {error ? (
        <div className="connect-error" role="alert">
          <p>{error.message}</p>
          {error.detail ? (
            <details>
              <summary>Details</summary>
              <p>{error.detail}</p>
            </details>
          ) : null}
        </div>
      ) : null}
      {text ? <textarea className="sheet writer-text" aria-label={task.title} value={text} readOnly={busy} onChange={(event) => setText(event.target.value)} /> : null}
    </div>
  );
}

/** Extras for people who have a key of their own. Everything else on this site works without it. */
export function AiTools({ comparison, hours }: { comparison: Comparison; hours: number }) {
  const ai = useAiConnect();
  return (
    <section className="ai" aria-labelledby="ai-title">
      <div className="ai-side">
        <h2 id="ai-title" className="mid">
          Two extras with your own AI key
        </h2>
        <p>
          Your key goes straight from this browser to the provider. It is never sent to our server, and it is gone when you reload the page, unless you tick “Remember until I close this tab”.
          {ai.session ? ` When you press a button below, your résumé and the advert go to ${PROVIDERS[ai.session.provider].label}.` : " Nothing is sent before you connect and press a button."}
        </p>
        <ConnectPanel ai={ai} />
      </div>
      {ai.session ? (
        <div className="ai-main">
          {AI_TASKS.map((task) => (
            <AiWriter key={task.id} task={task} config={ai.session as AiConfig} comparison={comparison} hours={hours} />
          ))}
        </div>
      ) : (
        <ul className="ai-main ai-offer">
          {AI_TASKS.map((task) => (
            <li key={task.id}>
              <h3 className="writer-title">{task.title}</h3>
              <p>{task.about}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
