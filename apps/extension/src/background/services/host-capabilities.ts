let multiActivity = false;

const listeners = new Set<() => void>();

export const supportsMultiActivity = (): boolean => multiActivity;

export const onMultiActivitySupport = (listener: () => void): void => {
  listeners.add(listener);
};

export const setMultiActivitySupport = (supported: boolean): void => {
  const gained = supported && !multiActivity;
  multiActivity = supported;

  if (gained) for (const listener of listeners) listener();
};