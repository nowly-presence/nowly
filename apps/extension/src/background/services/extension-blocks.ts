import { getEffectiveApiUrl } from "@/background/services/api-state";
import { getExtensionBlock, setExtensionBlock } from "@/background/storage/extension-blocks.store";
import { emptyExtensionBlock, EXTENSION_BLOCK_RESPONSE_LIMIT, type ExtensionBlockState } from "@/shared/extension-blocks";
import { ExtensionBlockPublicSchema, type ExtensionStore } from "@nowly/shared/extension-blocks";

const REQUEST_TIMEOUT_MS = 10_000;
let queue: Promise<unknown> = Promise.resolve();

const currentStore = (): ExtensionStore => (import.meta.env.BROWSER === "firefox" ? "firefox" : "chrome");

export const getExtensionBlockSnapshot = async (): Promise<ExtensionBlockState> => {
  const apiBaseUrl = getEffectiveApiUrl();
  const version = chrome.runtime.getManifest().version;
  const cached = await getExtensionBlock();
  return cached.apiBaseUrl === apiBaseUrl && cached.version === version ? cached : emptyExtensionBlock(apiBaseUrl, version);
};

const readLimited = async (response: Response): Promise<string> => {
  if (!response.ok || Number(response.headers.get("content-length")) > EXTENSION_BLOCK_RESPONSE_LIMIT) throw new Error("INVALID_ANSWER");

  const reader = response.body?.getReader();

  if (!reader) throw new Error("INVALID_ANSWER");

  let text = "";
  let bytes = 0;
  const decoder = new TextDecoder();

  try {
    while (true) {
      const chunk = await reader.read();

      if (chunk.done) break;

      bytes += chunk.value.byteLength;

      if (bytes > EXTENSION_BLOCK_RESPONSE_LIMIT) throw new Error("ANSWER_TOO_LARGE");

      text += decoder.decode(chunk.value, { stream: true });
    }

    return text + decoder.decode();
  } finally {
    await reader.cancel().catch(() => {});
  }
};

export const refreshExtensionBlock = (): Promise<ExtensionBlockState> => {
  const result = queue.then(async () => {
    const apiBaseUrl = getEffectiveApiUrl();
    const version = chrome.runtime.getManifest().version;

    try {
      const url = new URL(`${apiBaseUrl}/extension/blocks`);

      if (
        url.username ||
        url.password ||
        (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)))
      ) throw new Error("INVALID_ENDPOINT");

      url.searchParams.set("version", version);
      url.searchParams.set("store", currentStore());
      const response = await fetch(url, {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        credentials: "omit",
        cache: "no-store",
        referrerPolicy: "no-referrer",
        redirect: "error"
      });

      const answer = ExtensionBlockPublicSchema.parse(JSON.parse(await readLimited(response)));

      if (getEffectiveApiUrl() !== apiBaseUrl) return getExtensionBlockSnapshot();

      const next: ExtensionBlockState = {
        blocked: answer.blocked,
        message: answer.blocked ? answer.message : null,
        checkedAt: Date.now(),
        apiBaseUrl,
        version
      };
      await setExtensionBlock(next);
      return next;
    } catch {
      const snapshot = await getExtensionBlockSnapshot();
      await setExtensionBlock(snapshot);
      return snapshot;
    }
  });
  queue = result.catch(() => {});
  return result;
};