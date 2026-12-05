import { browsers, sendEvent, retentionPlan, localStateSchema, type EventInput } from "@nowly/telemetry";
import { getEffectiveApiUrl } from "@/background/services/api-state";
import { getAnalyticsConsent } from "@/background/storage/device.store";
import { getSettings } from "@/background/storage/settings.store";
import { IS_CANARY } from "@/shared/brand";

const KEY = "productTelemetryV1";

// Coarse family only, from the user agent. The relay talks to the statistics server with one fixed user agent, so this is the only browser signal.
export const browserOf = (agent: string, firefox = import.meta.env.BROWSER === "firefox"): (typeof browsers)[number] => {
  if (firefox) return "firefox";
  if (/Edg(e|A|iOS)?\//.test(agent)) return "edge";
  if (/OPR\//.test(agent)) return "opera";
  if (/Vivaldi\//.test(agent)) return "vivaldi";

  return /Chrome\//.test(agent) ? "chrome" : "other";
};

let pending: Promise<unknown> = Promise.resolve();

const canSendTelemetry = async (): Promise<boolean> => {
  if (!(await getAnalyticsConsent())) return false;

  return !IS_CANARY || (await getSettings()).developerMode === true;
};

const sendProductEvent = (input: EventInput): Promise<boolean> =>
  sendEvent(
    getEffectiveApiUrl(),
    {
      ...input,
      data: {
        ...input.data,
        browser: browserOf(navigator.userAgent)
      }
    } as EventInput,
    canSendTelemetry,
    IS_CANARY ? { canary: true } : undefined
  );

const serialized = <T>(task: () => Promise<T>): Promise<T> => {
  const next = pending.then(task, task);
  pending = next.catch(() => {});
  return next;
};

export const clearProductTelemetry = (): Promise<void> => serialized(() => chrome.storage.local.remove(KEY));

export const trackProduct = (
  input: EventInput,
  dedup?: {
    daily?: string;
    once?: string;
  }
): Promise<void> =>
  serialized(async () => {
    if (!(await canSendTelemetry())) return;

    const now = Date.now();
    const day = new Date(now).toISOString().slice(0, 10);
    const result = await chrome.storage.local.get(KEY);

    let state = localStateSchema.safeParse(result[KEY]).data;

    if (!state) {
      const ok = await sendProductEvent({
        name: "extension_first_seen",
        source: "extension",
        data: { cohort_day: day }
      });

      if (!ok || !(await canSendTelemetry())) return;

      state = {
        startedAt: now,
        returned: [],
        daily: {},
        once: []
      };
      await chrome.storage.local.set({ [KEY]: state });
    }

    const alreadyDaily = Boolean(dedup?.daily && state.daily[dedup.daily] === day);

    if (dedup?.once && state.once.includes(dedup.once)) return;

    const ok = alreadyDaily || (await sendProductEvent(input));

    if (!ok || !(await canSendTelemetry())) return;

    if (dedup?.daily) state.daily[dedup.daily] = day;
    if (dedup?.once) state.once.push(dedup.once);

    if (input.name === "extension_active" || input.name === "presence_used") {
      const retention = retentionPlan(state, now);
      if (
        retention &&
        (await sendProductEvent({
          name: "retention_return",
          source: "extension",
          data: retention
        }))
      ) state.returned.push(retention.day);
    }

    if (await canSendTelemetry()) await chrome.storage.local.set({ [KEY]: state });
  });