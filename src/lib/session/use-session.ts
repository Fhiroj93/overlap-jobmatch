"use client";

import { useSyncExternalStore } from "react";
import { current, EMPTY, subscribe, type Session } from "./store";

export function useSession(): Session {
  return useSyncExternalStore(subscribe, current, () => EMPTY);
}

function subscribeToAddress(listener: () => void): () => void {
  window.addEventListener("popstate", listener);
  window.addEventListener("hashchange", listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener("hashchange", listener);
  };
}

/** The part of the address after #. The result has its own address, so "back" brings the visitor to their texts. */
export function useHash(): string {
  return useSyncExternalStore(subscribeToAddress, () => window.location.hash.slice(1), () => "");
}

export function goTo(hash: string): void {
  const address = hash ? `#${hash}` : window.location.pathname;
  window.history.pushState(null, "", address);
  window.dispatchEvent(new PopStateEvent("popstate"));
}
