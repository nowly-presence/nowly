import type { Handler } from "@/background/router/router";
import { acceptLegalDocuments, checkLegalDocuments, getLegalState } from "@/background/services/legal-documents";
import { broadcastActiveTab } from "@/background/managers/activity-manager";

export const handleGetLegalState: Handler<"GET_LEGAL_STATE"> = () => getLegalState();

export const handleCheckLegalDocuments: Handler<"CHECK_LEGAL_DOCUMENTS"> = async (payload) => {
  const state = await checkLegalDocuments({ force: payload?.force === true });
  await broadcastActiveTab().catch(() => {});
  return state;
};

const CONFIRMATION_PAGES = ["sidepanel/index.html", "popup/index.html"];

// The framed popup carries its frame key in the hash.
const isConfirmationPage = (url?: string): boolean => CONFIRMATION_PAGES.some((page) => url?.split("#")[0] === chrome.runtime.getURL(page));

export const handleAcceptLegalDocuments: Handler<"ACCEPT_LEGAL_DOCUMENTS"> = async (input, sender) => {
  if (sender.id !== chrome.runtime.id || !isConfirmationPage(sender.url)) {
    return {
      ok: false,
      state: await getLegalState(),
      error: "confirmationRequired"
    };
  }

  const result = await acceptLegalDocuments(input);
  if (result.ok) await broadcastActiveTab().catch(() => {});
  return result;
};