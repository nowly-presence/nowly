import { openNowlyPanel } from "@/background/services/open-panel";
import { loadCreatorNotifyPref } from "@/shared/creator/creator-notify-pref";
import { loadDrafts } from "@/shared/creator/creator-storage";
import { planSubmissionNotices, type NotifiedMap, type SubmissionNoticeKind } from "@/shared/creator/submission-notification";
import { loadLocale, localeFolder } from "@/shared/locales";
import { persistAppView, setPendingSidepanelNav } from "@/shared/sidepanel-view";
import { presenceSlug } from "@nowly/presence-creator/creator-draft";
import type { CreatorDraft, CreatorSubmission } from "@nowly/presence-creator/creator-types";

const CREATOR_NOTIFIED_KEY = "creatorSubmissionNotified";
const NOTIFICATION_PREFIX = "nowly-submission:";
const PREVIEW_MAX = 120;

type Catalog = Record<
  string,
  {
    message?: string;
  }
>;

const TEXT_KEYS: Record<
  SubmissionNoticeKind,
  {
    title: string;
    body?: string;
  }
> = {
  changes_requested: { title: "creatorNotifyChangesTitle" },
  rejected: { title: "creatorNotifyRejectedTitle" },
  approved: {
    title: "creatorNotifyApprovedTitle",
    body: "creatorNotifyApprovedBody"
  },
  in_progress: {
    title: "creatorNotifyInProgressTitle",
    body: "creatorNotifyInProgressBody"
  },
  published: {
    title: "creatorNotifyPublishedTitle",
    body: "creatorNotifyPublishedBody"
  },
  comment: {
    title: "creatorNotifyCommentTitle",
    body: "creatorNotifyCommentBody"
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

const hasPermission = (): Promise<boolean> =>
  chrome.permissions
    .contains({
      permissions: ["notifications"]
    })
    .catch(() => false);

const loadCatalog = async (): Promise<Catalog | null> => {
  const folder = localeFolder(await loadLocale());
  const response = await fetch(chrome.runtime.getURL(`_locales/${folder}/messages.json`)).catch(() => null);

  const body: unknown = response?.ok ? await response.json().catch(() => null) : null;
  return isRecord(body) ? (body as Catalog) : null;
};

const text = (catalog: Catalog | null, key: string): string => catalog?.[key]?.message || chrome.i18n.getMessage(key);

const preview = (value: string | undefined): string => value?.replace(/\s+/g, " ").trim().slice(0, PREVIEW_MAX) ?? "";

const loadNotified = async (): Promise<NotifiedMap> => {
  const stored = await chrome.storage.local.get(CREATOR_NOTIFIED_KEY);

  const value = stored[CREATOR_NOTIFIED_KEY];
  return isRecord(value) ? (value as NotifiedMap) : {};
};

const notify = (catalog: Catalog | null, draft: CreatorDraft, kind: SubmissionNoticeKind, submission: CreatorSubmission): void => {
  const keys = TEXT_KEYS[kind];
  const title = text(catalog, keys.title);
  const body = keys.body ? text(catalog, keys.body) : preview(submission.note) || draft.name;

  void chrome.notifications.create(`${NOTIFICATION_PREFIX}${submission.id}`, {
    type: "basic",
    iconUrl: chrome.runtime.getURL("icons/icon128.png"),
    title,
    message: body || title
  });
};

export const notifySubmissionChanges = async (latest: readonly CreatorSubmission[]): Promise<void> => {
  const submitted = Object.values(await loadDrafts()).flatMap((draft) =>
    draft.submission
      ? [
          {
            draft,
            submission: draft.submission
          }
        ]
      : []
  );

  const draftsById = new Map(submitted.map((entry) => [entry.submission.id, entry.draft]));
  const plan = planSubmissionNotices(latest, Object.fromEntries(submitted.map((entry) => [entry.submission.id, entry.submission])), await loadNotified());

  await chrome.storage.local.set({ [CREATOR_NOTIFIED_KEY]: plan.notified });

  if (plan.notices.length === 0 || !chrome.notifications || (await loadCreatorNotifyPref()) !== true || !(await hasPermission())) return;

  const catalog = await loadCatalog();

  for (const notice of plan.notices) {
    const submission = latest.find((entry) => entry.id === notice.id);
    const draft = draftsById.get(notice.id);

    if (submission && draft) notify(catalog, draft, notice.kind, submission);
  }
};

export const registerCreatorNotificationClicks = (): void => {
  if (!chrome.notifications) return;

  chrome.notifications.onClicked.addListener((notificationId) => {
    if (!notificationId.startsWith(NOTIFICATION_PREFIX)) return;

    void (async () => {
      const submissionId = notificationId.slice(NOTIFICATION_PREFIX.length);
      const draft = Object.values(await loadDrafts()).find((entry) => entry.submission?.id === submissionId);

      if (draft?.submission?.status === "published") {
        await setPendingSidepanelNav({
          view: "store",
          slug: presenceSlug(draft.name)
        });
        persistAppView("store");
      } else if (draft) {
        await setPendingSidepanelNav({
          view: "creator",
          draftId: draft.id
        });
        persistAppView("creator");
      }

      openNowlyPanel();
      await chrome.notifications.clear(notificationId);
    })();
  });
};