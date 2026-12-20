import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

let opened = false;

const set = (next: boolean) => {
  opened = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const aiPanel = {
  open: () => set(true),
  close: () => set(false)
};

export const useAiPanel = (): boolean => useSyncExternalStore(subscribe, () => opened);