import type { IgnoredLine, IgnoreReason } from "@/lib/advert/types";
import { plural } from "@/lib/text/words";

const REASONS: Record<IgnoreReason, string> = {
  cookies: "Cookie text",
  menu: "Menu",
  button: "Button",
  counter: "Counter",
  similar: "Another job",
  site: "Text of the job site",
  repeat: "Said twice",
};

/** Adverts are copied from busy pages. Here is what we left out, so that nobody has to trust us blindly. */
export function Ignored({ lines }: { lines: readonly IgnoredLine[] }) {
  if (!lines.length) return null;
  return (
    <details className="ignored">
      <summary>We left out {plural(lines.length, "line")} of the text you pasted</summary>
      <ul>
        {lines.map((line, index) => (
          <li key={index}>
            <b>{REASONS[line.reason]}:</b> {line.text}
          </li>
        ))}
      </ul>
    </details>
  );
}
