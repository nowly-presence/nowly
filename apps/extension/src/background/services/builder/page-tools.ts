import { z } from "zod";
import { resolveFocusedTab } from "@/background/services/focused-tab";
import { AI_PAGE_TOOLS } from "@/shared/builder/catalog";
import type { CreatorExtraction } from "@nowly/presence-creator/creator-types";

export type AiPageToolName = keyof typeof AI_PAGE_TOOLS;

export const isPageTool = (name: string): name is AiPageToolName => name in AI_PAGE_TOOLS;

type PageToolResult = {
  ok: true;
  summary: string;
  data: unknown;
  image?: string;
} | {
  ok: false;
  error: string;
};

const NO_PAGE = "No web page is open. Call open_page first, or ask the user to open the site (and reload it if it was opened before Nowly was installed).";

const AI_TAB_KEY = "aiTab";
const BEAM_MS = 3000;
const LOAD_TIMEOUT_MS = 15000;

const aiTab = async (): Promise<chrome.tabs.Tab | undefined> => {
  const stored = await chrome.storage.session.get(AI_TAB_KEY);

  const id = stored[AI_TAB_KEY];

  return typeof id === "number" ? chrome.tabs.get(id).catch(() => undefined) : undefined;
};

const currentUrl = async (): Promise<string> => {
  const tab = (await aiTab()) ?? (await resolveFocusedTab());

  return URL.canParse(tab?.url ?? "") ? new URL(tab?.url ?? "").origin + new URL(tab?.url ?? "").pathname : "";
};

const askPage = async (message: Record<string, unknown>): Promise<unknown> => {
  const tab = (await aiTab()) ?? (await resolveFocusedTab());

  if (tab?.id == null || !/^https?:\/\//.test(tab.url ?? "")) return null;

  void chrome.tabs
    .sendMessage(tab.id, {
      type: "CREATOR_BEAM",
      ms: BEAM_MS
    })
    .catch(() => null);
  return chrome.tabs.sendMessage(tab.id, message).catch(() => null);
};

const SHOT_QUALITY = 50;
const SHOT_QUALITY_LOW = 25;
const SHOT_MAX_LENGTH = 700000;
const SHOT_SETTLE_MS = 800;
const DATA_URL_PREFIX = "data:image/jpeg;base64,";

const screenshot = async (tab: chrome.tabs.Tab | undefined): Promise<string | undefined> => {
  if (tab?.id == null || !/^https?:\/\//.test(tab.url ?? "")) return undefined;

  try {
    await chrome.tabs.update(tab.id, { active: true });
    await new Promise((resolve) => setTimeout(resolve, SHOT_SETTLE_MS));
    let url = await chrome.tabs.captureVisibleTab(tab.windowId, {
      format: "jpeg",
      quality: SHOT_QUALITY
    });

    if (url.length > SHOT_MAX_LENGTH) url = await chrome.tabs.captureVisibleTab(tab.windowId, {
      format: "jpeg",
      quality: SHOT_QUALITY_LOW
    });

    return url.startsWith(DATA_URL_PREFIX) && url.length <= SHOT_MAX_LENGTH ? url.slice(DATA_URL_PREFIX.length) : undefined;
  } catch {
    return undefined;
  }
};

const waitForLoad = (tabId: number): Promise<void> =>
  new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      chrome.tabs.onUpdated.removeListener(onUpdated);
      resolve();
    };
    const onUpdated = (id: number, info: chrome.tabs.OnUpdatedInfo) => {
      if (id === tabId && info.status === "complete") done();
    };
    const timer = setTimeout(done, LOAD_TIMEOUT_MS);

    chrome.tabs.onUpdated.addListener(onUpdated);
  });

const openPage = async (raw: unknown): Promise<PageToolResult> => {
  const parsed = AI_PAGE_TOOLS.open_page.input.safeParse(raw);

  if (!parsed.success) return {
    ok: false,
    error: describeIssues(parsed.error)
  };

  const existing = await aiTab();

  const tab =
    existing?.id == null
      ? await chrome.tabs.create({
          url: parsed.data.url,
          active: true
        })
      : await chrome.tabs.update(existing.id, {
          url: parsed.data.url,
          active: true
        });

  if (tab?.id == null) return {
    ok: false,
    error: "Could not open the tab."
  };

  await chrome.storage.session.set({ [AI_TAB_KEY]: tab.id });
  await waitForLoad(tab.id);

  const loaded = await chrome.tabs.get(tab.id);

  const shown = new URL(loaded.url ?? parsed.data.url);

  void chrome.tabs
    .sendMessage(tab.id, {
      type: "CREATOR_BEAM",
      ms: BEAM_MS
    })
    .catch(() => null);
  return {
    ok: true,
    summary: shown.hostname + shown.pathname,
    data: {
      url: shown.origin + shown.pathname,
      title: loaded.title ?? ""
    },
    image: await screenshot(loaded)
  };
};

const describeIssues = (error: z.ZodError): string => error.issues.map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`).join("; ");

const inspectPage = async (raw: unknown): Promise<PageToolResult> => {
  const parsed = AI_PAGE_TOOLS.inspect_page.input.safeParse(raw);

  if (!parsed.success) return {
    ok: false,
    error: describeIssues(parsed.error)
  };

  const outline = await askPage({
    type: "CREATOR_OUTLINE",
    maxNodes: parsed.data.maxNodes
  });
  return outline
    ? {
        ok: true,
        summary: "page outline",
        data: {
          url: await currentUrl(),
          outline
        }
      }
    : { ok: false, error: NO_PAGE };
};

const pickElement = async (raw: unknown): Promise<PageToolResult> => {
  const parsed = AI_PAGE_TOOLS.pick_element.input.safeParse(raw);

  if (!parsed.success) return {
    ok: false,
    error: describeIssues(parsed.error)
  };

  const { selector, read } = parsed.data;
  const extraction = (await askPage({
    type: "CREATOR_EXTRACT",
    variables: [
      {
        id: "probe",
        name: "probe",
        source: {
          kind: "element",
          selector,
          read
        }
      }
    ]
  })) as CreatorExtraction | null;

  if (!extraction) return {
    ok: false,
    error: NO_PAGE
  };

  const value = extraction.values[0]?.value;
  return value
    ? {
        ok: true,
        summary: `${selector} read as ${read}`,
        data: {
          url: await currentUrl(),
          value
        }
      }
    : { ok: false, error: `Nothing found for "${selector}".` };
};

const screenshotPage = async (): Promise<PageToolResult> => {
  const image = await screenshot((await aiTab()) ?? (await resolveFocusedTab()));
  return image ? { ok: true, summary: "screenshot", data: { url: await currentUrl() }, image } : { ok: false, error: NO_PAGE };
};

const clickElement = async (raw: unknown): Promise<PageToolResult> => {
  const parsed = AI_PAGE_TOOLS.click_element.input.safeParse(raw);

  if (!parsed.success) return {
    ok: false,
    error: describeIssues(parsed.error)
  };

  const clicked = await askPage({
    type: "CREATOR_CLICK",
    selector: parsed.data.selector
  });
  return clicked === true
    ? { ok: true, summary: `clicked ${parsed.data.selector}`, data: null }
    : { ok: false, error: `Nothing to click for "${parsed.data.selector}".` };
};

export const runPageTool = (name: AiPageToolName, raw: unknown): Promise<PageToolResult> => {
  if (name === "open_page") return openPage(raw);

  if (name === "screenshot_page") return screenshotPage();

  if (name === "click_element") return clickElement(raw);

  return name === "inspect_page" ? inspectPage(raw) : pickElement(raw);
};