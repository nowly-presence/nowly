import { togglePopupFrame } from "@/background/services/popup-frame-script";

const POPUP_PAGE = "popup/index.html";
const FRAME_KEYS = "popupFrameKeys";

type FrameKeys = Record<string, number>;

const readKeys = async (): Promise<FrameKeys> => ((await chrome.storage.session.get(FRAME_KEYS))[FRAME_KEYS] as FrameKeys | undefined) ?? {};

const activeTab = async (): Promise<chrome.tabs.Tab | undefined> =>
  (
    await chrome.tabs.query({
      active: true,
      lastFocusedWindow: true
    })
  )[0];

const openRegularPopup = async (tabId: number): Promise<void> => {
  await chrome.action.setPopup({
    tabId,
    popup: POPUP_PAGE
  });
  await chrome.action.openPopup?.().catch(() => {});
};

export const openPopupFrame = async (given?: chrome.tabs.Tab): Promise<void> => {
  const tab = given ?? (await activeTab());

  if (tab?.id === undefined) return;

  const key = crypto.randomUUID();
  await chrome.storage.session.set({
    [FRAME_KEYS]: {
      ...(await readKeys()),
      [key]: tab.id
    }
  });

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: togglePopupFrame,
      args: [`${chrome.runtime.getURL(POPUP_PAGE)}#${key}`]
    });
  } catch {
    await openRegularPopup(tab.id);
  }
};

export const checkPopupFrame = async (key: string, sender: chrome.runtime.MessageSender): Promise<boolean> => {
  const keys = await readKeys();

  const tabId = keys[key];

  if (tabId === undefined) return false;

  delete keys[key];
  await chrome.storage.session.set({ [FRAME_KEYS]: keys });

  return tabId === sender.tab?.id;
};