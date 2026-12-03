import { getEffectiveApiUrl } from "@/background/services/api-state";
import { API_BASE_URL } from "@/shared/constants";

export const VERSION_HEADER = "X-Nowly-Version";

const isApiRequest = (url: string): boolean => url.startsWith(getEffectiveApiUrl()) || url.startsWith(API_BASE_URL);

export const installVersionHeader = (): void => {
  const original = globalThis.fetch.bind(globalThis);

  globalThis.fetch = (input, init) => {
    const url = input instanceof Request ? input.url : String(input);

    if (!isApiRequest(url)) return original(input, init);

    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    headers.set(VERSION_HEADER, chrome.runtime.getManifest().version);

    return original(input, { ...init, headers });
  };
};