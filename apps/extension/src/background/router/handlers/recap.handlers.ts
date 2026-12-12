import type { Handler } from "@/background/router/router";
import { getRecapState, markRecapSeen } from "@/background/services/recap";

export const handleGetRecap: Handler<"GET_RECAP"> = () => getRecapState();

export const handleMarkRecapSeen: Handler<"MARK_RECAP_SEEN"> = async () => {
  await markRecapSeen();
  return {
    ok: true
  };
};