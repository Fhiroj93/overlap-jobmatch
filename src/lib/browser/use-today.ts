"use client";

import { useSyncExternalStore } from "react";

const never = () => () => undefined;

/** Today, or null while the page is still the one that was made on the server, because that one does not know the date. */
export function useToday(): Date | null {
  const day = useSyncExternalStore(never, () => new Date().toDateString(), () => null);
  return day ? new Date(day) : null;
}
