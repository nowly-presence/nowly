import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { flagEnabled } from "@nowly/shared/feature-flags";
import { FEATURE_FLAG_SEED_KEY, FEATURE_FLAGS_KEY, parseStoredFlags } from "@/shared/feature-flags";

type FlagsValue = (id: string) => boolean;

// Unknown, offline or not yet loaded: hidden.
const FlagsContext = createContext<FlagsValue>(() => false);

export const FeatureFlagsProvider = ({ children }: {
  children: ReactNode;
}) => {
  const [seed, setSeed] = useState("");
  const [flags, setFlags] = useState<Record<string, number>>({});

  useEffect(() => {
    const apply = (stored: Record<string, unknown>) => {
      if (typeof stored[FEATURE_FLAG_SEED_KEY] === "string") setSeed(stored[FEATURE_FLAG_SEED_KEY]);
      if (FEATURE_FLAGS_KEY in stored) setFlags(parseStoredFlags(stored[FEATURE_FLAGS_KEY])?.flags ?? {});
    };
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "local") apply(Object.fromEntries(Object.entries(changes).map(([key, change]) => [key, change.newValue])));
    };

    void chrome.storage.local.get([FEATURE_FLAG_SEED_KEY, FEATURE_FLAGS_KEY]).then(apply);
    chrome.storage.onChanged.addListener(onChanged);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, []);

  const value = useMemo<FlagsValue>(() => (id) => seed !== "" && flagEnabled(seed, id, flags[id]), [seed, flags]);

  return (
    <FlagsContext.Provider value={value}>
      {children}
    </FlagsContext.Provider>
  );
};

/** `useFlag("f_k3x9a2bq")`: ids come from the staff Flags page. */
export const useFlag = (id: string): boolean => useContext(FlagsContext)(id);

/** `<Flag id="f_k3x9a2bq">...</Flag>` renders its children only when the flag is on for this install. */
export const Flag = ({ id, children }: { id: string; children: ReactNode }) => (useFlag(id) ? <>{children}</> : null);