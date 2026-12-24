"use client";

import { useRef, useState, type DragEvent, type ReactNode } from "react";
import type { Advice } from "@/lib/session/advise";
import { useFile } from "./use-file";

interface PaperProps {
  side: "you" | "job";
  label: string;
  placeholder: string;
  text: string;
  fileName?: string | null;
  advice: Advice | null;
  /** What we recognised, drawn under the text. */
  found: (id: string) => ReactNode;
  /** Tabs above the paper. */
  tabs?: ReactNode;
  children?: ReactNode;
  onText(text: string, fileName: string | null): void;
  onAdvice(kind: "swap" | "split"): void;
  onFocusSide(side: "you" | "job" | null): void;
}

const FILES = ".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";

/** There is one sheet per side, so its text field has a fixed name. The round button uses it to put the cursor there. */
export const fieldId = (side: "you" | "job") => `text-${side}`;

/** One half of the first screen: a sheet of paper you can write on, paste on or drop a file on. The whole half takes the file. */
export function Paper({ side, label, placeholder, text, fileName, advice, found, tabs, children, onText, onAdvice, onFocusSide }: PaperProps) {
  const id = fieldId(side);
  const picker = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const file = useFile((next, name) => onText(next, name));

  function drop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    onFocusSide(null);
    const [dropped] = event.dataTransfer.files;
    if (dropped) void file.read(dropped);
    else if (event.dataTransfer.getData("text/plain")) onText(event.dataTransfer.getData("text/plain"), null);
  }

  return (
    <section
      className="half"
      data-side={side}
      data-over={over || undefined}
      aria-labelledby={`${id}-label`}
      onDragOver={(event) => {
        event.preventDefault();
        if (!over) onFocusSide(side);
        setOver(true);
      }}
      onDragLeave={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
        setOver(false);
        onFocusSide(null);
      }}
      onDrop={drop}
    >
      <span className="stage-word" data-word={side} data-in="edit" aria-hidden>
        {side === "you" ? "You" : "Job"}
      </span>
      {tabs}
      <div className="paper">
        <div className="paper-head">
          <label id={`${id}-label`} htmlFor={id} className="paper-label">
            {label}
          </label>
          <input ref={picker} type="file" accept={FILES} className="sr-only" tabIndex={-1} aria-hidden onChange={(event) => { void file.read(event.target.files?.[0]); event.target.value = ""; }} />
          <button type="button" className="paper-file" onClick={() => picker.current?.click()}>
            Open a file
          </button>
        </div>
        <textarea
          id={id}
          className="paper-text"
          value={text}
          placeholder={placeholder}
          spellCheck={false}
          aria-describedby={`${id}-found`}
          onFocus={() => onFocusSide(side)}
          onBlur={() => onFocusSide(null)}
          onChange={(event) => {
            file.forget();
            onText(event.target.value, null);
          }}
        />
        {over ? <p className="paper-drop">Drop it here</p> : null}
        <div className="paper-foot">
          {file.state.status === "reading" ? (
            <p role="status">Reading {file.state.name}</p>
          ) : file.state.status === "failed" ? (
            <p role="alert">{file.state.message}</p>
          ) : advice ? (
            <div className="paper-advice" role="status">
              <p>{advice.text}</p>
              {advice.action ? (
                <button type="button" onClick={() => advice.action && onAdvice(advice.action.kind)}>
                  {advice.action.label}
                </button>
              ) : null}
            </div>
          ) : null}
          {found(`${id}-found`)}
          {fileName ? <p className="paper-name">From {fileName}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}
