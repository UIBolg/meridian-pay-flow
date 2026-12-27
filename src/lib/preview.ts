import { useSyncExternalStore } from "react";

/** Situations that are hard to cause on purpose, switched on from the Preview screen. */
type Preview = { connection: "normal" | "slow" | "offline"; code: "works" | "expired" };

const usual: Preview = { connection: "normal", code: "works" };
const STORAGE_KEY = "wared-preview";

function load(): Preview {
  try {
    return { ...usual, ...(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Preview) };
  } catch {
    return usual;
  }
}

let current = load();
const listeners = new Set<() => void>();

export const preview = () => current;

export function setPreview(next: Partial<Preview>) {
  current = { ...current, ...next };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // The choice lasts until the app is closed.
  }
  listeners.forEach((notify) => notify());
}

export function usePreview() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    preview,
    () => usual,
  );
}
