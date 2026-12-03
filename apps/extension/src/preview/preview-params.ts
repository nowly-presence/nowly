export type PreviewAccount = "out" | "in" | "choice" | "error";

const ACCOUNTS: readonly PreviewAccount[] = ["out", "in", "choice", "error"];

export type PreviewStaff = "none" | "moderator" | "admin";

const STAFF_ROLES: readonly PreviewStaff[] = ["none", "moderator", "admin"];

export type PreviewScenario = "live" | "idle" | "nohost" | "nodiscord" | "paused" | "empty";

const SCENARIOS: readonly PreviewScenario[] = ["live", "idle", "nohost", "nodiscord", "paused", "empty"];

export type PreviewCustom = "live" | "detected" | "none";

const CUSTOM_MODES: readonly PreviewCustom[] = ["live", "detected", "none"];

export type PreviewNative = "ok" | "ipc-denied";

const NATIVE_STATES: readonly PreviewNative[] = ["ok", "ipc-denied"];

const params = new URLSearchParams(location.search);

const scenarioParam = params.get("scenario");
const accountParam = params.get("account");
const nativeParam = params.get("native");
const seasonParam = params.get("season");
const support = params.get("support") === "1";
const advent = Number(params.get("advent"));

export const previewParams = {
  scenario: SCENARIOS.find((value) => value === scenarioParam) ?? (support ? "idle" : "live"),
  lang: params.get("lang"),
  theme: params.get("theme") ?? "light",
  view: params.get("view") ?? "activity",
  slug: params.get("slug"),
  customActivityId: params.get("customActivity"),
  host: params.get("host"),
  onboarding: params.get("onboarding") === "1",
  scriptsDenied: params.get("scripts") === "0",
  developer: params.get("dev") === "1",
  review: params.get("review") === "1",
  blocked: params.get("blocked") === "1",
  staff: STAFF_ROLES.find((value) => value === params.get("staff")) ?? "none",
  reveal: params.get("reveal") === "1",
  customLive: CUSTOM_MODES.find((value) => value === params.get("custom")) ?? "none",
  season: seasonParam ?? (advent ? "winter" : null),
  advent: advent > 0 ? Math.min(24, advent) : null,
  packages: params.get("packages")?.split(",").filter(Boolean) ?? [],
  capture: params.get("capture") === "1",
  support,
  account: ACCOUNTS.find((value) => value === accountParam) ?? "out",
  native: NATIVE_STATES.find((value) => value === nativeParam) ?? "ok"
};