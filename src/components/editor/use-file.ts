"use client";

import { useState } from "react";

export type FileState = { status: "idle" } | { status: "reading"; name: string } | { status: "failed"; message: string };

/** Reads a dropped or chosen file into plain text. The PDF and Word readers are only loaded when somebody needs them. */
export function useFile(onText: (text: string, name: string) => void) {
  const [state, setState] = useState<FileState>({ status: "idle" });

  async function read(file: File | undefined) {
    if (!file) return;
    setState({ status: "reading", name: file.name });
    try {
      const { readDocument } = await import("@/lib/documents/read-document");
      const document = await readDocument(file);
      if (document.kind === "pdf" && !document.signals.hasTextLayer) {
        setState({ status: "failed", message: "This PDF is a photo of a page, so there is no text in it. Save it as a PDF again from Word or Google Docs, or paste the text here." });
        return;
      }
      onText(document.text, file.name);
      setState({ status: "idle" });
    } catch (error) {
      setState({ status: "failed", message: error instanceof Error && error.name === "DocumentError" ? error.message : "This file could not be opened. Copy the text and paste it here instead." });
    }
  }

  return { state, read, forget: () => setState({ status: "idle" }) };
}
