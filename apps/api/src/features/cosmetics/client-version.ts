import { AsyncLocalStorage } from "node:async_hooks";
import type { MiddlewareHandler } from "hono";

export const VARIANTS_MIN_VERSION: readonly [number, number, number] = [2, 6, 3];

const store = new AsyncLocalStorage<{
  legacy: boolean;
}>();

export const isLegacyVersion = (header: string | undefined): boolean => {
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(header ?? "");

  if (!match) return true;

  const version = [
    Number(match[1]),
    Number(match[2]),
    Number(match[3])
  ];
  const at = VARIANTS_MIN_VERSION.findIndex((part, index) => version[index] !== part);

  return at !== -1 && version[at] < VARIANTS_MIN_VERSION[at];
};

export const clientVersion: MiddlewareHandler = (c, next) => store.run({ legacy: isLegacyVersion(c.req.header("x-nowly-version")) }, next);

export const servesLegacyPackages = (): boolean => store.getStore()?.legacy ?? false;