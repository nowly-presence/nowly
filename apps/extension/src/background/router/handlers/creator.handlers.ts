import { syncCreatorDrafts } from "@/background/services/creator-drafts-sync";
import { publishCreatorTest, stopCreatorTest } from "@/background/managers/creator-test";
import type { Handler } from "@/background/router/router";
import { fetchSubmissions, getCreatorAccount, submitPresence } from "@/background/services/creator-api";
import { loadPublishedPresence, probePublishedPresence } from "@/background/services/creator-published";
import { openSubmissionForReview, sendProposal } from "@/background/services/creator-proposals";
import { resolveFocusedTab } from "@/background/services/focused-tab";
import type { CreatorExtraction, CreatorPick } from "@nowly/presence-creator/creator-types";
import { activateCreatorPresence, activateSubmissionTest } from "@/background/managers/creator-presence";

const isHttpTab = (
  tab: chrome.tabs.Tab | undefined
): tab is chrome.tabs.Tab & {
  id: number;
  url: string;
} => tab?.id != null && typeof tab.url === "string" && /^https?:\/\//.test(tab.url);

const isPick = (value: unknown): value is CreatorPick => Boolean(value) && typeof value === "object" && typeof (value as CreatorPick).selector === "string";

const isExtraction = (value: unknown): value is CreatorExtraction =>
  Boolean(value) && typeof value === "object" && Array.isArray((value as CreatorExtraction).values);

export const handleCreatorActivateLocal: Handler<"CREATOR_ACTIVATE_LOCAL"> = ({ draftId }) =>
  activateCreatorPresence(draftId).catch((error) => ({
    ok: false,
    error: error instanceof Error ? error.message : "CREATOR_ACTIVATION_FAILED"
  }));

export const handleTestSubmission: Handler<"TEST_SUBMISSION"> = ({ id }) =>
  activateSubmissionTest(id).catch((error) => ({
    ok: false,
    error: error instanceof Error ? error.message : "CREATOR_ACTIVATION_FAILED"
  }));

export const handleEditSubmission: Handler<"EDIT_SUBMISSION"> = ({ id }) => openSubmissionForReview(id);

export const handleCreatorSendProposal: Handler<"CREATOR_SEND_PROPOSAL"> = (payload) => sendProposal(payload);

export const handleCreatorPickStart: Handler<"CREATOR_PICK_START"> = async ({ labels }) => {
  const tab = await resolveFocusedTab();

  if (!isHttpTab(tab)) return {
    ok: false,
    error: "NO_TAB"
  };

  try {
    const pick: unknown = await chrome.tabs.sendMessage(tab.id, {
      type: "CREATOR_PICK_START",
      labels
    });
    return isPick(pick) ? { ok: true, pick } : { ok: false, error: "CANCELLED" };
  } catch {
    return {
      ok: false,
      error: "UNREACHABLE"
    };
  }
};

export const handleCreatorPickCancel: Handler<"CREATOR_PICK_CANCEL"> = async () => {
  const tab = await resolveFocusedTab();
  if (isHttpTab(tab)) await chrome.tabs.sendMessage(tab.id, { type: "CREATOR_PICK_CANCEL" }).catch(() => undefined);
  return {
    ok: true
  };
};

export const handleCreatorExtract: Handler<"CREATOR_EXTRACT"> = async ({ variables }) => {
  const tab = await resolveFocusedTab();

  if (!isHttpTab(tab)) return {
    ok: false,
    error: "NO_TAB"
  };

  try {
    const extraction: unknown = await chrome.tabs.sendMessage(tab.id, {
      type: "CREATOR_EXTRACT",
      variables
    });
    return isExtraction(extraction) ? { ok: true, extraction } : { ok: false, error: "UNREACHABLE" };
  } catch {
    return {
      ok: false,
      error: "UNREACHABLE",
      url: tab.url
    };
  }
};

const PROBE_TICK_MS = 1000;
const PROBE_TICKS = 15;
const PROBE_SETTLE_TICKS = 6;

export const handleCreatorProbePage: Handler<"CREATOR_PROBE_PAGE"> = async ({ url, variables }) => {
  const tab = await chrome.tabs
    .create({
      url,
      active: false
    })
    .catch(() => undefined);

  const tabId = tab?.id;

  if (tabId == null) return {
    ok: false,
    error: "NO_TAB"
  };

  let last: CreatorExtraction | undefined;
  let loaded = 0;

  try {
    for (let tick = 0; tick < PROBE_TICKS && loaded < PROBE_SETTLE_TICKS; tick++) {
      await new Promise((resolve) => setTimeout(resolve, PROBE_TICK_MS));

      if ((await chrome.tabs.get(tabId)).status !== "complete") continue;

      loaded++;
      const extraction: unknown = await chrome.tabs
        .sendMessage(tabId, {
          type: "CREATOR_EXTRACT",
          variables
        })
        .catch(() => null);

      if (!isExtraction(extraction)) continue;

      last = extraction;

      if (extraction.values.length > 0 && extraction.values.every((entry) => entry.value)) break;
    }
  } catch {
    return {
      ok: false,
      error: "UNREACHABLE"
    };
  } finally {
    await chrome.tabs.remove(tabId).catch(() => undefined);
  }

  return last ? { ok: true, extraction: last } : { ok: false, error: "UNREACHABLE" };
};

export const handleCreatorHighlight: Handler<"CREATOR_HIGHLIGHT"> = async ({ selector }) => {
  const tab = await resolveFocusedTab();

  if (!isHttpTab(tab)) return {
    ok: false
  };

  const found: unknown = await chrome.tabs
    .sendMessage(tab.id, {
      type: "CREATOR_HIGHLIGHT",
      selector
    })
    .catch(() => false);
  return {
    ok: found === true
  };
};

export const handleCreatorTestActivity: Handler<"CREATOR_TEST_ACTIVITY"> = ({ activity, discordAppId, domains = [], updatedSlug }) =>
  activity ? publishCreatorTest(activity, { discordAppId, domains, updatedSlug }) : stopCreatorTest();

export const handleCreatorGetAccount: Handler<"CREATOR_GET_ACCOUNT"> = () => getCreatorAccount();

export const handleCreatorSubmit: Handler<"CREATOR_SUBMIT"> = (payload) => submitPresence(payload);

export const handleCreatorProbePublished: Handler<"CREATOR_PROBE_PUBLISHED"> = ({ slug }) => probePublishedPresence(slug);

export const handleCreatorLoadPublished: Handler<"CREATOR_LOAD_PUBLISHED"> = ({ slug }) => loadPublishedPresence(slug);

export const handleCreatorFetchSubmissions: Handler<"CREATOR_FETCH_SUBMISSIONS"> = ({ ids }) => fetchSubmissions(ids);

export const handleCreatorSyncDrafts: Handler<"CREATOR_SYNC_DRAFTS"> = () => syncCreatorDrafts();