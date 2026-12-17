import { categoryOf } from "@nowly/telemetry";
import { trackProduct } from "@/background/telemetry";
import { addActiveSlugToState, clearActiveSlugsFromState, clearTabPresences, getActiveSlugsSnapshot, getTabPresence, getTabPresencesSnapshot, hasActiveSession, isTabMuted, notifyBroadcastStateChanged, removeActiveSession, removeActiveSessions, removeActiveSlugFromState, removeActiveSlugsFromState, removeTabPresence, removeTabPresencesBySlug, setActiveSessionStartedAt, setTabMuted, upsertTabPresence } from "@/background/services/background-context";
import { sendActiveHeartbeat } from "@/background/services/active-heartbeat";
import { appIdOf, broadcastMessage, pickBroadcastEntry, pickCompanions } from "@/background/managers/broadcast-selection";
import { supportsMultiActivity } from "@/background/services/host-capabilities";
import type { TabPresenceEntry } from "@/background/services/tab-presence";
import { broadcastActivities, broadcastSlugs } from "@/shared/broadcast";
import { discordAppIdOf } from "@nowly/shared/discord-app";
import { mapPresenceData, postNative } from "@/background/services/native";
import { applySiteTimer } from "@/background/services/site-timers";
import { verifyPresenceRelease } from "@/background/services/release-security";
import { checkDraftContent } from "@/background/services/content-rules-draft";
import { getEffectiveCustomPresence } from "@/background/services/custom-activity-detection";
import { getCurrentActivity, getPresences, setCurrentActivity, setDebug } from "@/background/storage/presences.store";
import { getSettings } from "@/background/storage/settings.store";
import { recordUsageDay } from "@/background/storage/support.store";
import { legalDocumentsPending } from "@/background/services/legal-documents";
import { CDN_BASE_URL } from "@/shared/constants";
import { customActivityIdOf } from "@/shared/custom-activity";
import type { BroadcastActivity, ExtensionSettings, PresenceData, StoredPresence } from "@/shared/types";
import { showCreatorImages } from "@/background/managers/creator-presence";
import { isCreatorPresence } from "@/shared/creator/creator-presence";

const clampText = (value: string | undefined, maxLength: number): string | undefined => {
  if (!value) return undefined;

  const trimmed = value.trim();

  if (!trimmed) return undefined;

  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
};

const normalizeText = (value: string | undefined, maxLength: number): string | undefined => {
  const normalized = clampText(value, maxLength);
  return normalized && normalized.length >= 2 ? normalized : undefined;
};

const normalizeTextUrl = (value: unknown, text: string | undefined): string | undefined => {
  if (!text?.trim() || typeof value !== "string" || value.length > 2048) return undefined;

  try {
    const url = new URL(value);

    if (url.protocol !== "https:" || !url.hostname || url.username || url.password) return undefined;

    return url.href.length <= 2048 ? url.href : undefined;
  } catch {
    return undefined;
  }
};

const normalizeTimestamp = (value: number | undefined): number | undefined => {
  if (!Number.isFinite(value)) return undefined;
  if (!value || value <= 0) return undefined;

  return Math.floor(value > 10_000_000_000 ? value / 1000 : value);
};

const normalizeImage = (value: string | undefined): string | undefined => {
  if (!value) return undefined;
  if (value.startsWith("http://")) return undefined;

  const extensionAsset = value.match(/^chrome-extension:\/\/[^/]+\/presences\/([^/]+)\/assets\/(.+)$/i);

  if (extensionAsset?.[1] && extensionAsset[2] && CDN_BASE_URL) {
    return `${CDN_BASE_URL.replace(/\/+$/, "")}/presences/${extensionAsset[1]}/assets/${extensionAsset[2]}`;
  }

  if (value.startsWith("https://")) return value;
  if (/^[a-z0-9_-]{1,64}$/i.test(value)) return value;

  return undefined;
};

export { pickBroadcastEntry };

export const normalizeActivity = (activity: PresenceData, fallbackName: string): PresenceData => {
  const allowedTypes = new Set([0, 1, 2, 3, 5]);
  const details = normalizeText(activity.details, 128);
  const state = normalizeText(activity.state, 128);
  return {
    name: clampText(activity.name, 128) ?? fallbackName,
    details,
    state,
    detailsUrl: normalizeTextUrl(activity.detailsUrl, details),
    stateUrl: normalizeTextUrl(activity.stateUrl, state),
    startTimestamp: normalizeTimestamp(activity.startTimestamp),
    endTimestamp: normalizeTimestamp(activity.endTimestamp),
    largeImageKey: normalizeImage(activity.largeImageKey),
    largeImageText: normalizeText(activity.largeImageText, 128),
    smallImageKey: normalizeImage(activity.smallImageKey),
    smallImageText: normalizeText(activity.smallImageText, 128),
    type: allowedTypes.has(activity.type ?? 0) ? activity.type : 0,
    statusDisplayType:
      activity.statusDisplayType === 0 || activity.statusDisplayType === 1 || activity.statusDisplayType === 2 ? activity.statusDisplayType : undefined,
    buttons: activity.buttons
      ?.filter((button) => button.url.startsWith("https://"))
      .slice(0, 2)
      .map((button) => ({
        label: clampText(button.label, 32) ?? "Open",
        url: button.url
      }))
  };
};

export const shouldHoldDiscord = async (presence: StoredPresence): Promise<boolean> => {
  const settings = await getSettings();

  if (settings.presencePaused) return true;
  if (presence.snoozeUntil && presence.snoozeUntil > Date.now()) return true;
  if (settings.scheduleEnabled === false) return false;

  const schedule = presence.schedule ?? settings.globalSchedule;

  if (schedule) {
    const now = new Date();
    const day = now.getDay();

    if (!schedule.days.includes(day)) return true;

    if (schedule.start && schedule.end) {
      const minutes = now.getHours() * 60 + now.getMinutes();
      const [startH, startM] = schedule.start.split(":").map(Number);
      const [endH, endM] = schedule.end.split(":").map(Number);

      const startMinutes = startH * 60 + startM;
      const endMinutes = endH * 60 + endM;

      if (minutes < startMinutes || minutes > endMinutes) return true;
    }
  }

  return false;
};

const toBroadcast = async (entry: TabPresenceEntry, settings: ExtensionSettings): Promise<BroadcastActivity> => ({
  slug: entry.slug,
  presence: await applySiteTimer(entry, settings.preserveSiteTimer === true),
  updatedAt: entry.updatedAt,
  appId: appIdOf(entry)
});

const clearBroadcast = async (): Promise<void> => {
  postNative({ type: "CLEAR_ACTIVITY" });
  await setCurrentActivity(null);
};

const recordCustomUse = (): void =>
  void trackProduct(
    {
      name: "presence_used",
      source: "extension",
      data: {
        category: "other",
        origin: "custom"
      }
    },
    { daily: "use:custom:other" }
  );

export const broadcastActiveTab = async (): Promise<void> => {
  if (await legalDocumentsPending()) {
    await clearBroadcast();
    notifyBroadcastStateChanged();
    return;
  }

  const settings = await getSettings();

  const custom = await getEffectiveCustomPresence();

  if (custom && settings.presencePaused) {
    postNative({ type: "CLEAR_ACTIVITY" });
    await setCurrentActivity({
      slug: custom.slug,
      presence: custom.presence,
      updatedAt: Date.now(),
      appId: custom.appId
    });
    notifyBroadcastStateChanged();
    return;
  }

  const entry = custom ? null : await pickBroadcastEntry(settings);
  const primary: BroadcastActivity | null = custom
    ? { slug: custom.slug, presence: custom.presence, updatedAt: Date.now(), appId: custom.appId }
    : entry
      ? await toBroadcast(entry, settings)
      : null;

  if (!primary) {
    await clearBroadcast();
    notifyBroadcastStateChanged();
    return;
  }

  const multiActivityHost = supportsMultiActivity();
  const companions = multiActivityHost && settings.multiActivity !== false ? await pickCompanions(settings, appIdOf(primary)) : [];
  const others = await Promise.all(companions.map((companion) => toBroadcast(companion, settings)));

  const submitted = postNative(broadcastMessage(primary, others, multiActivityHost));

  if (submitted) {
    if (custom) recordCustomUse();

    for (const activity of custom ? others : [primary, ...others]) await recordProductUse(activity.slug);
  }

  await setCurrentActivity(others.length ? { ...primary, others } : primary);
  if (!custom || others.length) void recordUsageDay().catch(() => {});

  notifyBroadcastStateChanged();
};

export const resumeStoredActivityIfAllowed = async (): Promise<void> => {
  if (await legalDocumentsPending()) {
    await clearBroadcast();
    return;
  }

  const [current, presences, settings] = await Promise.all([
    getCurrentActivity(),
    getPresences(),
    getSettings()
  ]);

  if (settings.presencePaused || !current) {
    if (settings.presencePaused) postNative({ type: "CLEAR_ACTIVITY" });
    return;
  }

  const stored = broadcastActivities(current);

  if (stored.some((activity) => customActivityIdOf(activity.slug))) {
    await broadcastActiveTab();
    return;
  }

  const allowed: BroadcastActivity[] = [];

  for (const activity of stored) {
    const presence = presences[activity.slug];
    if (presence && !(await shouldHoldDiscord(presence))) allowed.push(activity);
  }

  const [primary, ...others] = allowed;

  if (!primary) {
    postNative({ type: "CLEAR_ACTIVITY" });
    return;
  }

  const multiActivityHost = supportsMultiActivity();
  const submitted = postNative(broadcastMessage(primary, multiActivityHost && settings.multiActivity !== false ? others : [], multiActivityHost));

  if (submitted) for (const activity of allowed) await recordProductUse(activity.slug);
};

const recordProductUse = async (slug: string): Promise<void> => {
  const stored = (await getPresences())[slug];

  if (!stored) return;

  const category = categoryOf(stored.metadata.category);
  const origin = stored.source === "bundle" ? "bundle" : stored.source === "local" || stored.source === "creator" ? "local" : "store";
  void trackProduct(
    {
      name: "presence_used",
      source: "extension",
      data: { category, origin }
    },
    { daily: `use:${origin}:${category}` }
  );
};

const addActiveSlug = async (slug: string): Promise<void> => {
  await addActiveSlugToState(slug);

  if (await hasActiveSession(slug)) return;

  await setActiveSessionStartedAt(slug, Date.now());
  void sendActiveHeartbeat([slug]);
};

export const removeActiveSlug = async (slug: string, _reason: string): Promise<void> => {
  await removeActiveSlugFromState(slug);
  await removeActiveSession(slug);
};

export const removeActiveSlugs = async (slugs: string[], _reason: string): Promise<void> => {
  await Promise.all([
    removeActiveSlugsFromState(slugs),
    removeActiveSessions(slugs)
  ]);
};

const clearActiveSlugs = async (reason: string): Promise<void> => {
  const slugs = await getActiveSlugsSnapshot();
  await Promise.all(slugs.map((slug) => removeActiveSlug(slug, reason)));
  await clearActiveSlugsFromState();
};

const NO_TAB_ID = -1;

export const handleActivityUpdate = async (slug: string, activity: PresenceData, tabId?: number): Promise<{
  ok: boolean;
}> => {
  const resolvedTabId = tabId ?? NO_TAB_ID;

  if (await isTabMuted(resolvedTabId)) return {
    ok: false
  };

  const presences = await getPresences();

  const stored = presences[slug];

  if (!stored?.release) return {
    ok: false
  };
  if (!stored.enabled) {
    const current = await getCurrentActivity();
    if (broadcastSlugs(current).includes(slug)) await handleClearActivity(slug);
    return {
      ok: false
    };
  }

  if (await shouldHoldDiscord(stored)) {
    await removeTabPresence(resolvedTabId);
    const appName = activity.appName ?? stored.release.metadata.name;
    const normalizedActivity = normalizeActivity(activity, appName);
    const presence = mapPresenceData(normalizedActivity);
    await setCurrentActivity({
      slug,
      presence,
      updatedAt: Date.now()
    });
    await broadcastActiveTab();
    return {
      ok: true
    };
  }

  const verified: Awaited<ReturnType<typeof verifyPresenceRelease>> = isCreatorPresence(stored)
    ? { ok: true }
    : await verifyPresenceRelease(stored.release, slug);

  if (!verified.ok) {
    await setDebug({
      stage: "security",
      message: `[${slug}] ${verified.error ?? "release verification failed"}`,
      updatedAt: Date.now()
    });
    return {
      ok: false
    };
  }

  if (isCreatorPresence(stored)) {
    if (await checkDraftContent(stored.creator.draft)) return {
      ok: false
    };

    void showCreatorImages(slug).catch(() => {});
  }

  const appId = discordAppIdOf(stored.release.metadata.discordAppId);

  if (!appId) {
    await setDebug({
      stage: "discord-app",
      message: `[${slug}] invalid discordAppId in the release metadata`,
      updatedAt: Date.now()
    });
    return {
      ok: false
    };
  }

  const appName = activity.appName ?? stored.release.metadata.name;
  const normalizedActivity = normalizeActivity(activity, appName);
  const presence = mapPresenceData(normalizedActivity);

  await upsertTabPresence(resolvedTabId, {
    slug,
    presence,
    updatedAt: Date.now(),
    appId
  });
  await addActiveSlug(slug);
  await broadcastActiveTab();

  await setDebug({
    stage: "activity",
    message: presence.details ?? "activity received",
    updatedAt: Date.now()
  });

  return {
    ok: true
  };
};

export const handleClearActivity = async (slug?: string): Promise<{
  ok: boolean;
}> => {
  if (slug) {
    await removeTabPresencesBySlug(slug);
    await removeActiveSlug(slug, "clear");
  } else {
    await clearTabPresences();
    await clearActiveSlugs("clear");
  }

  await broadcastActiveTab();

  await setDebug({
    stage: "clear",
    message: "activity cleared",
    updatedAt: Date.now()
  });

  return {
    ok: true
  };
};

export const handleRemovedTab = async (tabId: number): Promise<void> => {
  const closedEntry = await getTabPresence(tabId);
  await removeTabPresence(tabId);
  void setTabMuted(tabId, false);

  if (closedEntry && !(await getTabPresencesSnapshot()).some((entry) => entry.slug === closedEntry.slug)) {
    await removeActiveSlug(closedEntry.slug, "tab-closed");
  }

  void broadcastActiveTab();
  if (closedEntry) void setDebug({
    stage: "clear",
    message: "activity cleared (tab closed)",
    updatedAt: Date.now()
  });
};