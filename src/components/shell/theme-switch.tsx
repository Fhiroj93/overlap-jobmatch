"use client";

import { useTheme } from "@/lib/theme";
import { EclipseDiscs } from "./mini-overlap";

/** A disc larger than the page slides over it, like the moon over the sun. */
function eclipse(toDark: boolean): void {
  const reach = Math.hypot(window.innerWidth, window.innerHeight) * 0.56;
  const start = toDark ? window.innerWidth + reach : -reach;
  const middle = window.innerHeight / 2;
  document.documentElement.animate(
    { clipPath: [`circle(${reach}px at ${start}px ${middle}px)`, `circle(${reach}px at ${window.innerWidth / 2}px ${middle}px)`] },
    { duration: 780, easing: "cubic-bezier(0.62, 0.02, 0.2, 1)", pseudoElement: "::view-transition-new(root)" },
  );
}

export function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button type="button" className="theme-switch" aria-label={`Switch to the ${next} theme`} onClick={() => void setTheme(next, () => eclipse(next === "dark"))}>
      <EclipseDiscs dark={theme === "dark"} />
    </button>
  );
}
