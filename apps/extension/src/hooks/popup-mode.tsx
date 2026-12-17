import { createContext, useContext, type ReactNode } from "react";

const PopupModeContext = createContext(false);

export const PopupModeProvider = ({ children }: { children: ReactNode }) => <PopupModeContext.Provider value>{children}</PopupModeContext.Provider>;

export const usePopupMode = (): boolean => useContext(PopupModeContext);