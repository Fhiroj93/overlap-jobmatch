interface OverlapSwitchProps {
  on: boolean;
  label: string;
  /** Read aloud instead of the label when the label alone is not clear enough. */
  name?: string;
  onChange(on: boolean): void;
}

/** On and off are the idea of this site in small: two discs apart, or on top of each other. */
export function OverlapSwitch({ on, label, name, onChange }: OverlapSwitchProps) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={name} className="switch" onClick={() => onChange(!on)}>
      <span className="switch-plate" aria-hidden>
        <span className="switch-you" />
        <span className="switch-job">
          <span className="switch-both" />
        </span>
      </span>
      <span className="switch-label">{label}</span>
    </button>
  );
}
