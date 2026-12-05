"use client";

import { SearchCommand } from "@/features/docs-content/components/search-command";
import { useHotkeys } from "react-hotkeys-hook";
import { createContext, useContext, useState, type FC, type ReactNode } from "react";

const SearchContext = createContext<() => void>(() => {});

export const useOpenSearch = (): (() => void) => useContext(SearchContext);

const SearchProvider: FC<{
  children: ReactNode;
}> = ({ children }) => {
  const [open, setOpen] = useState(false);

  useHotkeys(
    "mod+k",
    (e) => {
      e.preventDefault();
      setOpen(true);
    },
    {
      enableOnFormTags: ["input", "textarea"]
    }
  );

  return (
    <SearchContext.Provider value={() => setOpen(true)}>
      <SearchCommand open={open} onOpenChange={setOpen} />
      {children}
    </SearchContext.Provider>
  );
};

export { SearchProvider };