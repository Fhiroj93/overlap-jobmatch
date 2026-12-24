/** Shows the gaps in a sentence, such as [number], as empty places. Only the visitor knows what goes there. */
export function Blanks({ text }: { text: string }) {
  return text.split(/(\[[^\]]+\])/).map((part, index) =>
    part.startsWith("[") ? (
      <span key={index} className="blank">
        {part}
      </span>
    ) : (
      part
    ),
  );
}
