import { useEffect, useState } from "react";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { sendMessage } from "@/lib/messages";
import { recapYearAt, type RecapState } from "@/shared/recap";

export const useRecap = (): RecapState | null => {
  const { state } = useExtensionState();
  const [recap, setRecap] = useState<RecapState | null>(null);
  const due = recapYearAt(new Date()) !== null;

  useEffect(() => {
    if (!due) return;

    void sendMessage("GET_RECAP").then(setRecap);
  }, [due, state.settings.recapEnabled, state.analyticsConsent]);

  return recap;
};