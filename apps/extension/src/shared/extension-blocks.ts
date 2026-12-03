import { ExtensionBlockPublicSchema } from "@nowly/shared/extension-blocks";

export const EXTENSION_BLOCK_KEY = "extensionBlock";
export const EXTENSION_BLOCK_ALARM = "extension-block-check";
export const EXTENSION_BLOCK_PERIOD_MINUTES = 5;
export const EXTENSION_BLOCK_RESPONSE_LIMIT = 64 * 1024;

export type ExtensionBlockState = {
  blocked: boolean;
  message: Record<string, string> | null;
  checkedAt: number | null;
  apiBaseUrl: string;
  version: string;
};

export const emptyExtensionBlock = (apiBaseUrl = "", version = ""): ExtensionBlockState => ({
  blocked: false,
  message: null,
  checkedAt: null,
  apiBaseUrl,
  version
});

export const normalizeExtensionBlock = (value: unknown): ExtensionBlockState => {
  if (!value || typeof value !== "object") return emptyExtensionBlock();

  const raw = value as Record<string, unknown>;
  const answer = ExtensionBlockPublicSchema.safeParse({
    blocked: raw.blocked,
    message: raw.message ?? null
  });

  if (!answer.success) return emptyExtensionBlock();

  return {
    blocked: answer.data.blocked,
    message: answer.data.blocked ? answer.data.message : null,
    checkedAt: typeof raw.checkedAt === "number" && Number.isFinite(raw.checkedAt) && raw.checkedAt > 0 ? raw.checkedAt : null,
    apiBaseUrl: typeof raw.apiBaseUrl === "string" ? raw.apiBaseUrl : "",
    version: typeof raw.version === "string" ? raw.version : ""
  };
};

export const extensionBlockMessage = (state: ExtensionBlockState, locale: string): string => state.message?.[locale] || state.message?.en || "";