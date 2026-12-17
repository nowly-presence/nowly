import { createCosmeticMockHandlers } from "@/preview/mock-cosmetics";
import type { PayloadOf, ResponseOf, RouterMessageType } from "@/background/router/contracts";
import type { OnboardingState } from "@/background/storage/onboarding.store";
import { buildCustomPresence, customActivitySlug } from "@/shared/custom-activity";
import { decodeImageDataUrl, sha256Hex } from "@/shared/custom-image";
import { CUSTOM_ACTIVITY_DETECTION_KEY } from "@/shared/custom-activity-detection";
import type { AccountSnapshot, CurrentActivity, CustomActivitiesState, CustomActivityDetection, ExtensionSettings, InstalledPresences, NativeStatus, RuntimeLogEntry, StoredCustomImage, TabActivity, TabState } from "@/shared/types";
import type { MockStorageArea } from "@/preview/mock-storage";
import { toStoredPresence, type CatalogFixture } from "@/preview/preview-fixtures";
import { discordIpcIssueCode, markDiscordIpcIssuePrompted, NO_DISCORD_IPC_ISSUE, type DiscordIpcIssue } from "@/shared/discord-ipc-prompt";
import { previewParams } from "@/preview/preview-params";
import { DEFAULT_SUPPORT_PROMPT, SUPPORT_PROMPT_KEY, withSnooze, type SupportPromptState } from "@/shared/support-prompt";
import { confirmLegalDocuments, emptyLegalState, normalizeLegalState } from "@nowly/shared/legal";
import { announcementRevision } from "@nowly/shared/announcements";
import { previewAnnouncements } from "@/preview/announcements-fixtures";
import { createPublicationMockHandlers } from "@/preview/activity-publication-mock";
import { createMockCreatorHandlers } from "@/preview/mock-creator";
import { createMockSubmissionHandlers } from "@/preview/mock-submission";
import { createMockReportHandlers } from "@/preview/mock-reports";
import type { MockHandlers } from "@/preview/mock-handlers";
import { buildCreatorPresence, creatorSlug } from "@/shared/creator/creator-presence";
import { loadDrafts } from "@/shared/creator/creator-storage";

type MockRouterContext = {
  local: MockStorageArea;
  session: MockStorageArea;
  catalog: CatalogFixture[];
  installedSlugs: string[];
  tabActivities: TabActivity[];
  logs: RuntimeLogEntry[];
  hasLiveActivity: boolean;
};

const MUTABLE_TAB_ID = 11;
const FALLBACK_TAB_HOST = "open.spotify.com";
const CATALOG_LATENCY_MS = 250;
const INSTALL_LATENCY_MS = 600;
const REPORT_LATENCY_MS = 500;
const SCRIPTS_GRANT_DELAY_MS = 4000;
const UPLOAD_LATENCY_MS = 700;
const PREVIEW_CDN = "https://cdn.nowly.me/custom";
const SYNC_LATENCY_MS = 700;
const LAST_SYNC_AGE_MS = 4 * 60_000;
const IPC_DENIED_RECONNECTS = 2;
const PREVIEW_USER = {
  id: "preview-user",
  name: "Gaëtan",
  image: null,
  discordId: "1"
};

const initialAccount = (): AccountSnapshot => {
  const { account } = previewParams;

  if (account === "out") return {
    signedIn: false
  };

  return {
    signedIn: true,
    user: PREVIEW_USER,
    lastSyncedAt: account === "choice" ? null : Date.now() - LAST_SYNC_AGE_MS,
    error: account === "error" ? "NETWORK" : null,
    pendingChoice: account === "choice"
  };
};

const PREVIEW_BLOCK_MESSAGE: Record<string, string> = {
  en: "A security issue was found in this version. Update to the latest release to keep using Nowly safely.",
  fr: "Une faille de sécurité a été trouvée dans cette version. Mettez à jour vers la dernière version pour continuer à utiliser Nowly en toute sécurité."
};

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const createMockRouter = ({ local, session, catalog, installedSlugs, tabActivities, logs, hasLiveActivity }: MockRouterContext) => {
  const { scenario, host } = previewParams;
  const bySlug = new Map(catalog.map((item) => [item.slug, item]));
  const [firstSlug, secondSlug] = installedSlugs;
  const likes = new Map<string, boolean>();
  let muted = false;
  let account = initialAccount();
  let creatorGranted = false;
  let announcements = previewParams.capture ? { ...previewAnnouncements(), items: [] } : previewAnnouncements();
  let userScriptsEnabled = !previewParams.scriptsDenied;
  const ipcDenied = previewParams.native === "ipc-denied";
  let native: NativeStatus = {
    connected: scenario !== "nohost",
    discordConnected: scenario !== "nohost" && scenario !== "nodiscord" && !ipcDenied,
    status: scenario === "nohost" ? "Specified native messaging host not found." : "connected",
    version: "1.4.2"
  };
  let discordIpcIssue: DiscordIpcIssue = ipcDenied ? { active: true, prompted: false } : NO_DISCORD_IPC_ISSUE;
  let reconnectsLeft = IPC_DENIED_RECONNECTS;

  const nativeStatus = (): NativeStatus =>
    native.connected && discordIpcIssue.active ? { ...native, code: discordIpcIssueCode(discordIpcIssue), codePrompted: discordIpcIssue.prompted } : native;

  const reconnectNative = (): NativeStatus => {
    if (discordIpcIssue.active && --reconnectsLeft <= 0) {
      discordIpcIssue = NO_DISCORD_IPC_ISSUE;
      native = {
        ...native,
        discordConnected: true,
        status: "discord connected"
      };
    }

    return nativeStatus();
  };

  if (previewParams.scriptsDenied) setTimeout(() => (userScriptsEnabled = true), SCRIPTS_GRANT_DELAY_MS);

  const readPresences = () => local.read<InstalledPresences>("presences", {});
  const writePresences = (presences: InstalledPresences) => local.set({ presences });
  const readSettings = () => local.read<ExtensionSettings>("settings", { presenceDisplayMode: "category" });
  const readCustom = () =>
    local.read<CustomActivitiesState>("customActivities", {
      items: [],
      activeId: null,
      activatedAt: null
    });
  const readImages = () => local.read<Record<string, StoredCustomImage>>("customActivityImages", {});
  const writeCustom = async (next: CustomActivitiesState) => {
    await local.set({ customActivities: next });
    const active = next.items.find((item) => item.id === next.activeId);
    const previous = await local.read<CurrentActivity | null>("currentActivity", null);

    if (active) {
      const presence = buildCustomPresence(active, next.activatedAt ?? Date.now());
      await local.set({
        currentActivity: {
          slug: customActivitySlug(active.id),
          presence,
          updatedAt: Date.now()
        }
      });
    } else if (previous?.slug.startsWith("custom:")) {
      await local.set({ currentActivity: null });
    }

    return next;
  };
  const readOnboarding = () =>
    local.read<OnboardingState>("onboarding", {
      devReplayOnboarding: false,
      onboardingCompleted: true,
      nativeSeenConnectedOnce: true,
      nativeAccounts: [],
      nativeAccount: ""
    });

  const updatePresence = async (slug: string, update: (presences: InstalledPresences) => void) => {
    const presences = await readPresences();
    update(presences);
    await writePresences(presences);
    return presences[slug] ?? null;
  };

  const tabState = (): TabState => {
    const firstUrl = firstSlug ? catalog.find((item) => item.slug === firstSlug)?.url?.[0] : undefined;
    return {
      tabId: MUTABLE_TAB_ID,
      hostname: host ?? (firstSlug ? (firstUrl ?? null) : FALLBACK_TAB_HOST),
      muted,
      installedSlug: host ? null : (firstSlug ?? null),
      silent: false,
      activities: muted ? tabActivities.filter((entry) => entry.tabId !== MUTABLE_TAB_ID) : tabActivities
    };
  };

  const handlers: MockHandlers = {
    ...createPublicationMockHandlers(),
    ...createCosmeticMockHandlers(),
    GET_EXTENSION_BLOCK: () => ({
      blocked: previewParams.blocked,
      message: previewParams.blocked ? PREVIEW_BLOCK_MESSAGE : null,
      checkedAt: Date.now(),
      apiBaseUrl: "",
      version: "2.6.3"
    }),
    GET_ANNOUNCEMENTS: () => announcements,
    REFRESH_ANNOUNCEMENTS: ({ locale }) => ({ ...announcements, locale }),
    MARK_ANNOUNCEMENT: async ({ id, action }) => {
      const item = announcements.items.find((item) => item.id === id);

      if (item && action === "read") {
        announcements = {
          ...announcements,
          read: [
            ...new Set([
              ...announcements.read,
              announcementRevision(item)
            ])
          ]
        };
        await local.set({ announcements });
      }

      return announcements;
    },
    GET_LEGAL_STATE: async () => {
      const stored = await local.get("legalDocuments");

      if (stored.legalDocuments) return normalizeLegalState(stored.legalDocuments);

      if (new URLSearchParams(window.location.search).get("legal") === "offline") {
        const offline = {
          ...emptyLegalState(),
          checkedAt: Date.now(),
          checkFailed: true
        };
        await local.set({ legalDocuments: offline });
        return offline;
      }

      const initial = emptyLegalState();
      const dates = {
        tos: "2026-10-24",
        privacy: "2026-10-25"
      };
      initial.dates = dates;
      const recordedAt = new Date().toISOString();
      const mode = new URLSearchParams(window.location.search).get("legal");

      if (mode !== "first") {
        initial.tosAcceptance = {
          date: dates.tos,
          recordedAt
        };
        initial.privacyAcknowledgement = {
          date: dates.privacy,
          recordedAt
        };
      }

      if (mode === "update") {
        initial.dates = {
          tos: "2026-10-26",
          privacy: "2026-10-26"
        };
      }

      await local.set({ legalDocuments: initial });
      return initial;
    },
    CHECK_LEGAL_DOCUMENTS: async () => normalizeLegalState((await local.get("legalDocuments")).legalDocuments),
    ACCEPT_LEGAL_DOCUMENTS: async (input) => {
      const state = normalizeLegalState((await local.get("legalDocuments")).legalDocuments);
      const result = confirmLegalDocuments(state, input, new Date().toISOString());
      if (result.ok) await local.set({ legalDocuments: result.state });
      return result;
    },
    GET_PRESENCES: readPresences,
    GET_SETTINGS: readSettings,
    SET_SETTINGS: async (partial) => {
      const next = { ...(await readSettings()), ...partial };
      await local.set({ settings: next });
      const current = await local.read<CurrentActivity | null>("currentActivity", null);
      if ("presencePaused" in partial && current) await local.set({
        currentActivity: {
          ...current,
          updatedAt: Date.now()
        }
      });
      return next;
    },
    GET_CURRENT_ACTIVITY: () => local.read<CurrentActivity | null>("currentActivity", null),
    SET_NATIVE_ACCOUNT: async ({ account }) => {
      const stored = await local.get("onboarding");
      await local.set({
        onboarding: {
          ...(stored.onboarding as object),
          nativeAccount: account
        }
      });
    },
    GET_NATIVE_STATUS: nativeStatus,
    CONNECT_NATIVE: reconnectNative,
    RESTART_NATIVE: () => {
      native = {
        ...native,
        status: "connected"
      };
      return reconnectNative();
    },
    ACKNOWLEDGE_DISCORD_IPC_ISSUE: () => {
      discordIpcIssue = markDiscordIpcIssuePrompted(discordIpcIssue);
      return nativeStatus();
    },
    GET_USER_SCRIPTS_STATUS: () => ({
      enabled: userScriptsEnabled,
      requiresUserToggle: true
    }),
    GET_ONBOARDING: readOnboarding,
    SET_ONBOARDING: async (partial) => {
      const next = { ...(await readOnboarding()), ...partial };
      await local.set({ onboarding: next });
      return next;
    },
    GET_TAB_STATE: tabState,
    RECORD_USAGE_DAY: () => ({ ok: true }),
    SNOOZE_SUPPORT_PROMPT: async ({ action }) => {
      const next = withSnooze(await local.read<SupportPromptState>(SUPPORT_PROMPT_KEY, DEFAULT_SUPPORT_PROMPT), action, Date.now());
      await local.set({ [SUPPORT_PROMPT_KEY]: next });
      return next;
    },
    SET_TAB_MUTED: async ({ muted: next }) => {
      muted = next;
      await session.set({ mutedTabIds: next ? [MUTABLE_TAB_ID] : [] });
      return tabState();
    },
    GET_PRESENCE_SETTINGS: () => local.read<Record<string, Record<string, unknown>>>("presenceSettings", {}),
    SET_PRESENCE_SETTINGS: async ({ slug, partial }) => {
      const all = await local.read<Record<string, Record<string, unknown>>>("presenceSettings", {});
      all[slug] = { ...(all[slug] ?? {}), ...partial };
      await local.set({ presenceSettings: all });
      return all[slug];
    },
    GET_RECAP: () => ({
      year: null,
      enabled: false,
      seen: false,
      summary: null
    }),
    MARK_RECAP_SEEN: () => ({ ok: true }),
    GET_ANALYTICS_CONSENT: async () => ({ granted: (await local.read<boolean>("analyticsConsent", false)) === true }),
    SET_ANALYTICS_CONSENT: async ({ granted }) => {
      await local.set({ analyticsConsent: granted });
      return { granted };
    },
    CHECK_UPDATES: () => (secondSlug ? { [secondSlug]: "2.0.0" } : {}),
    FETCH_PRESENCE_CATALOG: async () => {
      await delay(CATALOG_LATENCY_MS);
      return catalog.length ? { ok: true, items: catalog } : { ok: false, error: "CATALOG_REQUEST_FAILED" };
    },
    INSTALL_PRESENCE_FROM_API: async ({ slug }) => {
      await delay(INSTALL_LATENCY_MS);
      const item = bySlug.get(slug);

      if (!item) return {
        ok: false,
        error: "PRESENCE_NOT_FOUND"
      };

      await updatePresence(slug, (presences) => (presences[slug] = toStoredPresence(item)));
      return {
        ok: true
      };
    },
    CREATOR_ACTIVATE_LOCAL: async ({ draftId }) => {
      const draft = (await loadDrafts())[draftId];

      if (!draft) return {
        ok: false,
        error: "DRAFT_NOT_FOUND"
      };

      const slug = creatorSlug(draftId);
      await updatePresence(slug, (presences) => (presences[slug] = buildCreatorPresence(draft, {}, presences[slug])));
      return {
        ok: true,
        imagesPending: true
      };
    },
    UNINSTALL_PRESENCE: async ({ slug }) => {
      await updatePresence(slug, (presences) => delete presences[slug]);
      return {
        ok: true
      };
    },
    TOGGLE_PRESENCE: async ({ slug, enabled }) => {
      await updatePresence(slug, (presences) => {
        if (presences[slug]) presences[slug].enabled = enabled;
      });
      return {
        ok: true
      };
    },
    SNOOZE_PRESENCE: ({ slug, duration }) =>
      updatePresence(slug, (presences) => {
        if (presences[slug]) presences[slug] = {
          ...presences[slug],
          snoozeUntil: Date.now() + duration
        };
      }),
    CLEAR_SNOOZE: ({ slug }) =>
      updatePresence(slug, (presences) => {
        if (presences[slug]) delete presences[slug].snoozeUntil;
      }),
    SET_PRESENCE_SCHEDULE: ({ slug, schedule }) =>
      updatePresence(slug, (presences) => {
        if (presences[slug]) presences[slug] = { ...presences[slug], schedule };
      }),
    GET_PRESENCE_ENGAGEMENT: ({ slug }) => {
      const item = bySlug.get(slug);
      const liked = likes.get(slug) ?? false;
      return {
        liked,
        likeCount: (item?.likes ?? 0) + (liked ? 1 : 0),
        totalInstalls: item?.totalInstalls ?? 0,
        activeUsers: item?.activeUsers ?? 0
      };
    },
    SET_PRESENCE_LIKE: ({ slug, liked }) => {
      likes.set(slug, liked);
      return {
        ok: true,
        count: (bySlug.get(slug)?.likes ?? 0) + (liked ? 1 : 0)
      };
    },
    GET_DIAGNOSTIC: () => ({
      extensionInstalled: true,
      userScriptsActive: userScriptsEnabled,
      hostDetected: native.connected,
      discordConnected: Boolean(native.discordConnected),
      extensionVersion: "2.6.0",
      presenceInstalled: installedSlugs.length > 0,
      activityDetected: hasLiveActivity
    }),
    GET_RUNTIME_LOGS: () => logs,
    CLEAR_RUNTIME_LOGS: () => {
      logs.length = 0;
      return {
        ok: true
      };
    },
    REPORT_PRESENCE: async () => {
      await delay(REPORT_LATENCY_MS);
      return {
        ok: true
      };
    },
    EXPORT_DEVICE_DATA: () => ({
      ok: true,
      data: { deviceId: "preview" }
    }),
    DELETE_DEVICE_DATA: () => ({ ok: true }),
    SYNC_PRESENCE_SCRIPTS: () => ({ ok: true }),
    RECORD_EXTENSION_ACTIVE: () => ({ ok: true }),
    INSTALL_LOCAL_PRESENCE_ZIP: () => ({
      ok: false,
      error: "PREVIEW"
    }),
    GET_CUSTOM_ACTIVITIES: readCustom,
    SAVE_CUSTOM_ACTIVITY: async ({ draft }) => {
      const state = await readCustom();

      const existing = draft.id ? state.items.find((item) => item.id === draft.id) : undefined;
      const now = Date.now();
      const activity = {
        ...draft,
        id: existing?.id ?? crypto.randomUUID(),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now
      };
      await writeCustom({
        ...state,
        items: existing ? state.items.map((item) => (item.id === activity.id ? activity : item)) : [activity, ...state.items]
      });
      return {
        ok: true,
        activity
      };
    },
    DELETE_CUSTOM_ACTIVITY: async ({ id }) => {
      const state = await readCustom();

      const active = state.activeId === id;
      await writeCustom({
        items: state.items.filter((item) => item.id !== id),
        activeId: active ? null : state.activeId,
        activatedAt: active ? null : state.activatedAt
      });
      return {
        ok: true
      };
    },
    SET_CUSTOM_ACTIVITY_ACTIVE: async ({ id }) => {
      const state = await readCustom();

      const exists = id !== null && state.items.some((item) => item.id === id);
      if (id === null) await session.set({ [CUSTOM_ACTIVITY_DETECTION_KEY]: null });
      return writeCustom({
        ...state,
        activeId: exists ? id : null,
        activatedAt: exists ? Date.now() : null
      });
    },
    UPLOAD_CUSTOM_IMAGE: async ({ dataUrl }) => {
      await delay(UPLOAD_LATENCY_MS);
      const decoded = decodeImageDataUrl(dataUrl);

      if (!decoded.ok) return decoded;

      const hash = await sha256Hex(decoded.bytes);

      const images = await readImages();
      await local.set({
        customActivityImages: {
          ...images,
          [hash]: {
            dataUrl,
            mime: decoded.mime,
            size: decoded.bytes.length,
            createdAt: Date.now()
          }
        }
      });
      return {
        ok: true,
        image: {
          kind: "upload",
          hash,
          mime: decoded.mime,
          size: decoded.bytes.length,
          remoteId: hash,
          remoteUrl: `${PREVIEW_CDN}/${hash}`,
          lastUsedAt: Date.now()
        }
      };
    },
    GET_CUSTOM_IMAGES: async ({ hashes }) => {
      const images = await readImages();
      return Object.fromEntries(hashes.flatMap((hash) => (images[hash] ? [[hash, images[hash].dataUrl]] : [])));
    },
    GET_CUSTOM_ACTIVITY_DETECTION: () => session.read<CustomActivityDetection | null>(CUSTOM_ACTIVITY_DETECTION_KEY, null),
    GET_ACCOUNT: () => account,
    START_ACCOUNT_CONNECT: ({ permission }) => {
      if (permission === "creator") creatorGranted = true;
      account = {
        signedIn: true,
        user: PREVIEW_USER,
        lastSyncedAt: null,
        error: null,
        pendingChoice: true
      };
      return {
        ok: true
      };
    },
    NOWLY_SESSION: () => ({ ok: true }),
    SYNC_ACCOUNT: async () => {
      await delay(SYNC_LATENCY_MS);
      if (account.signedIn && !account.pendingChoice && !account.error) account = {
        ...account,
        lastSyncedAt: Date.now()
      };
      return account;
    },
    RESOLVE_SYNC_CHOICE: async () => {
      await delay(SYNC_LATENCY_MS);
      if (account.signedIn) account = {
        ...account,
        pendingChoice: false,
        lastSyncedAt: Date.now(),
        error: null
      };
      return account;
    },
    SIGN_OUT_ACCOUNT: () => (account = { signedIn: false }),
    ...createMockCreatorHandlers({
      user: () => (account.signedIn ? account.user : null),
      creator: () => creatorGranted
    }),
    ...createMockReportHandlers(),
    ...createMockSubmissionHandlers(),
    STOP_ACCOUNT_SYNC: async () => {
      await delay(SYNC_LATENCY_MS);
      account = { signedIn: false };
      return {
        ok: true
      };
    }
  };

  const dispatch = async <K extends RouterMessageType>(type: K, payload: PayloadOf<K>): Promise<ResponseOf<K> | undefined> => {
    const handler = handlers[type] as ((payload: PayloadOf<K>) => ResponseOf<K> | Promise<ResponseOf<K>>) | undefined;
    return handler ? structuredClone(await handler(payload)) : undefined;
  };

  return {
    dispatch,
    grantUserScripts: () => (userScriptsEnabled = true),
    userScriptsEnabled: () => userScriptsEnabled
  };
};