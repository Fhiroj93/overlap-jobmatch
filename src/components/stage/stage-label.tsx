import type { StageLabel as LabelModel } from "@/lib/overlap/labels";

const MEANING: Record<LabelModel["state"], string> = {
  shared: "you both have it",
  learned: "put in to try",
  covered: "comes along with what you put in",
  close: "you have something close",
  missing: "missing",
  extra: "only you have it",
};

interface StageLabelProps {
  label: LabelModel;
  onSet(id: string, inside: boolean): void;
  onLook(id: string | null): void;
}

/** One skill inside the discs. It can be dragged, and pressing it does the same as carrying it over the edge of the lens. */
export function StageLabel({ label, onSet, onLook }: StageLabelProps) {
  const inside = label.zone === "both";
  return (
    <button
      type="button"
      className="label"
      data-label={label.id}
      data-zone={label.zone}
      data-kind={label.kind}
      data-tone={label.tone}
      data-size={label.size}
      data-state={label.state}
      aria-pressed={label.kind === "ask" ? inside : undefined}
      aria-label={`${label.text}, ${MEANING[label.state]}`}
      onClick={() => {
        onLook(label.id);
        if (label.kind === "ask") onSet(label.id, !inside);
      }}
      onPointerEnter={(event) => event.pointerType === "mouse" && onLook(label.id)}
      onPointerLeave={(event) => event.pointerType === "mouse" && onLook(null)}
      onFocus={() => onLook(label.id)}
      onBlur={() => onLook(null)}
    >
      <span className="label-face">{label.text}</span>
    </button>
  );
}
