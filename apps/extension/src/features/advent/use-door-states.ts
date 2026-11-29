import { useCallback, useEffect, useState } from "react";
import type { OfferState } from "@nowly/shared/cosmetic-offers";
import { sendMessage } from "@/lib/messages";

const REFRESH_MS = 60_000;

export const useDoorStates = (keys: string[], today: Date) => {
  const [states, setStates] = useState<Record<string, OfferState>>({});
  const [offline, setOffline] = useState(false);
  const joined = keys.join(",");

  const refresh = useCallback(async () => {
    const result = await sendMessage("COSMETIC_OFFER_STATES", { keys: joined.split(",") });
    setOffline(!result.ok);

    if (result.ok) setStates(result.states);
  }, [joined]);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [refresh, today]);

  return { states, offline, refresh };
};