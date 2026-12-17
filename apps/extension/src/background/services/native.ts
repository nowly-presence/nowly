import { isRepeatedActivity, type SentActivities } from "@/background/services/activity-repeats";
import { setMultiActivitySupport } from "@/background/services/host-capabilities";
import { withSharedIcons } from "@/shared/shared-icons";
import { NOWLY_DISCORD_APP_ID } from "@nowly/shared/discord-app";
import { getDiscordIpcIssue, setDiscordIpcIssue } from "@/background/storage/discord-ipc-issue.store";
import { getOnboarding, setNativeSeenConnectedOnce, setOnboarding } from "@/background/storage/onboarding.store";
import { getHostUpdateVersion, refreshHostUpdate } from "@/background/services/host-updates";
import { NATIVE_HOST } from "@/shared/constants";
import { discordIpcIssueCode, markDiscordIpcIssuePrompted, NO_DISCORD_IPC_ISSUE, trackDiscordIpcIssue, type DiscordIpcIssue } from "@/shared/discord-ipc-prompt";
import type { NativeActivity, NativeMessage, NativeResponse, NativeStatus, PresenceData, PresencePayload } from "@/shared/types";

let nativePort: chrome.runtime.Port | null = null;
let lastActivity: SentActivities | null = null;
let connected = false;
let status = "not connected";
let connecting = false;
let discordConnected = false;
let version: string | undefined;
let latestVersion: string | undefined;
let lastAutoConnectAttemptAt = 0;
const AUTO_CONNECT_RETRY_MS = 5000;
const STATUS_RESPONSE_TIMEOUT_MS = 6000;
const statusWaiters = new Set<() => void>();
const responseListeners = new Set<(message: NativeResponse) => void>();
let discordIpcIssue: DiscordIpcIssue = NO_DISCORD_IPC_ISSUE;
let discordIpcIssueQueue: Promise<void> | null = null;
let account: string | undefined;
let accountHydration: Promise<void> | null = null;

export const hydrateNativeAccount = (): Promise<void> =>
  (accountHydration ??= getOnboarding()
    .then((stored) => {
      account ??= stored.nativeAccount;
    })
    .catch(() => {
      account ??= "";
    }));

export const selectNativeAccount = async (next: string): Promise<void> => {
  account = next;
  lastActivity = null;
  await setOnboarding({ nativeAccount: next });
  postNative({ type: "PING" });
};

const storeDiscordAccounts = (message: Extract<
  NativeResponse,
  {
    type: "PONG";
  }
>): void => {
  const accounts = message.accounts ?? [];
  const pin = accounts.length > 1 && account === "" ? message.profile?.id : undefined;

  if (pin) account = pin;

  void setOnboarding({
    nativeAccounts: accounts,
    ...(message.profile || accounts.length > 1 ? { nativeProfile: message.profile ?? null } : {}),
    ...(pin ? { nativeAccount: pin } : {})
  });
};

const hydrateDiscordIpcIssue = (): Promise<void> =>
  (discordIpcIssueQueue ??= getDiscordIpcIssue()
    .then((stored) => {
      discordIpcIssue = stored;
    })
    .catch(() => {}));

const updateDiscordIpcIssue = (update: (issue: DiscordIpcIssue) => DiscordIpcIssue): Promise<void> => {
  discordIpcIssueQueue = hydrateDiscordIpcIssue()
    .then(async () => {
      const next = update(discordIpcIssue);

      if (next === discordIpcIssue) return;

      discordIpcIssue = next;
      await setDiscordIpcIssue(next);
    })
    .catch(() => {});
  return discordIpcIssueQueue;
};

const discordIpcIssueStatus = (): Pick<NativeStatus, "code" | "codePrompted"> =>
  connected && discordIpcIssue.active ? { code: discordIpcIssueCode(discordIpcIssue), codePrompted: discordIpcIssue.prompted } : {};

export const mapPresenceData = (data: PresenceData): PresencePayload => ({
  name: data.name,
  details: data.details,
  state: data.state,
  detailsUrl: data.detailsUrl,
  stateUrl: data.stateUrl,
  startTime: data.startTimestamp,
  endTime: data.endTimestamp,
  largeImage: data.largeImageKey,
  largeText: data.largeImageText,
  smallImage: data.smallImageKey,
  smallText: data.smallImageText,
  type: data.type,
  statusDisplayType: data.statusDisplayType,
  buttons: data.buttons?.slice(0, 2)
});

export const getNativeStatus = (): NativeStatus => {
  const updateVersion = getHostUpdateVersion(version) ?? latestVersion;
  return {
    connected,
    status,
    discordConnected,
    version,
    latestVersion: updateVersion,
    updateAvailable: updateVersion !== undefined,
    ...discordIpcIssueStatus()
  };
};

export const onNativeResponse = (listener: (message: NativeResponse) => void): (() => void) => {
  responseListeners.add(listener);
  return () => responseListeners.delete(listener);
};

export const acknowledgeDiscordIpcIssue = async (): Promise<NativeStatus> => {
  await updateDiscordIpcIssue(markDiscordIpcIssuePrompted);
  return getNativeStatus();
};

export const refreshNativeStatus = (): NativeStatus => {
  void hydrateDiscordIpcIssue();
  void refreshHostUpdate();

  if (nativePort) {
    postNative({ type: "PING" });
  } else if (!connecting && Date.now() - lastAutoConnectAttemptAt >= AUTO_CONNECT_RETRY_MS) {
    lastAutoConnectAttemptAt = Date.now();
    connectNative({ silent: true });
  }

  return getNativeStatus();
};

const settleStatusWaiters = (): void => {
  for (const finish of statusWaiters) finish();
};

const retireNativePort = (nextStatus: string): chrome.runtime.Port | null => {
  const previous = nativePort;
  nativePort = null;
  lastActivity = null;
  connecting = false;
  connected = false;
  discordConnected = false;
  version = undefined;
  latestVersion = undefined;
  setMultiActivitySupport(false);
  status = nextStatus;
  settleStatusWaiters();
  return previous;
};

const closeNativePort = (port: chrome.runtime.Port | null): void => {
  try {
    port?.disconnect();
  } catch {}
};

const waitForNativeStatus = (): Promise<NativeStatus> => {
  if (!nativePort) return Promise.resolve(getNativeStatus());

  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timeout);
      statusWaiters.delete(finish);
      resolve(getNativeStatus());
    };
    const timeout = setTimeout(finish, STATUS_RESPONSE_TIMEOUT_MS);
    statusWaiters.add(finish);
  });
};

export const restartNative = (): Promise<NativeStatus> => {
  closeNativePort(retireNativePort("connecting"));
  connectNative();
  return waitForNativeStatus();
};

export const reconnectNative = (): Promise<NativeStatus> => {
  if (nativePort && (connected || connecting)) {
    postNative({ type: "PING" });
    return waitForNativeStatus();
  }

  return restartNative();
};

export const connectNative = (options: {
  silent?: boolean;
} = {}): void => {
  if (nativePort) return;
  if (connecting) return;

  let port: chrome.runtime.Port;

  try {
    port = chrome.runtime.connectNative(NATIVE_HOST);
  } catch (error) {
    retireNativePort(error instanceof Error ? error.message : "Nowly Host unavailable");
    return;
  }

  nativePort = port;
  connecting = true;
  if (!options.silent) status = "connecting";

  port.onMessage.addListener(async (message: NativeResponse) => {
    if (nativePort !== port) return;

    for (const listener of responseListeners) listener(message);

    const issueUpdated = updateDiscordIpcIssue((issue) => (nativePort === port ? trackDiscordIpcIssue(issue, message) : issue));

    if (message.type === "CONNECTED") {
      connecting = false;
      connected = true;
      status = "connected";
      version = message.version ?? version;
      setMultiActivitySupport(message.multiActivity === true);
    }

    if (message.type === "PONG") {
      connecting = false;
      connected = message.connected;
      status = message.status;
      version = message.version ?? version;
      latestVersion = message.updateAvailable ? message.latestVersion : undefined;
      setMultiActivitySupport(message.multiActivity === true);

      discordConnected = Boolean(message.discordConnected);
      if (discordConnected) void setNativeSeenConnectedOnce(true);
      if (discordConnected) storeDiscordAccounts(message);

      const waiters = [...statusWaiters];
      await issueUpdated;

      if (nativePort === port) {
        for (const finish of waiters) finish();
      }
    }

    if (message.type === "ERROR") {
      lastActivity = null;
      connecting = false;
      status = message.error;
    }
  });

  port.onDisconnect.addListener(() => {
    const reason = chrome.runtime.lastError?.message ?? "native disconnected";
    if (nativePort === port) retireNativePort(reason);
  });

  postNative({ type: "PING" });
  void hydrateNativeAccount().then(() => {
    if (nativePort === port && account) postNative({ type: "PING" });
  });
};

const withIcons = (message: NativeMessage): NativeMessage => {
  if (message.type === "SET_ACTIVITY") return {
    ...message,
    presence: withSharedIcons(message.presence, NOWLY_DISCORD_APP_ID)
  };
  if (message.type === "SET_ACTIVITIES") return {
    ...message,
    activities: message.activities.map(({ appId, presence }) => ({
      appId,
      presence: withSharedIcons(presence, appId)
    }))
  };

  return message;
};

const activitiesOf = (message: NativeMessage): NativeActivity[] | null => {
  if (message.type === "SET_ACTIVITY") return [
    {
      appId: NOWLY_DISCORD_APP_ID,
      presence: message.presence
    }
  ];

  return message.type === "SET_ACTIVITIES" ? message.activities : null;
};

export const postNative = (request: NativeMessage): boolean => {
  connectNative();

  if (!nativePort) return false;

  const now = Date.now();
  const message = withIcons(request);
  const activities = activitiesOf(message);

  if (activities && isRepeatedActivity(lastActivity, activities, now)) return true;

  try {
    nativePort.postMessage(!account ? message : { ...message, account });
    if (activities) lastActivity = {
      activities,
      sentAt: now
    };
    if (message.type === "CLEAR_ACTIVITY") lastActivity = null;
    return true;
  } catch (error) {
    closeNativePort(retireNativePort(error instanceof Error ? error.message : "native post failed"));
    return false;
  }
};