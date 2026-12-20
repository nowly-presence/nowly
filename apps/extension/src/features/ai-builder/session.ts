import { useSyncExternalStore } from "react";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { sendMessage } from "@/lib/messages";
import { AI_SESSION_KEY, emptyAiSession, normalizeAiSession, type AiCommand, type AiMode, type AiScopes, type AiSession } from "@/shared/builder/session";

export type { AiCall, AiCallStatus, AiHostState, AiMode, AiScopeId, AiSession } from "@/shared/builder/session";

const listeners = new Set<() => void>();

let session: AiSession = emptyAiSession();

const publish = (next: AiSession) => {
  session = next;
  listeners.forEach((listener) => listener());
};

void chrome.storage.session.get(AI_SESSION_KEY).then((stored) => publish(normalizeAiSession(stored[AI_SESSION_KEY])));

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "session" && changes[AI_SESSION_KEY]) publish(normalizeAiSession(changes[AI_SESSION_KEY].newValue));
});

const send = (command: AiCommand) => void sendMessage("AI_COMMAND", command);

export const aiSession = {
  start: () => send({ command: "start" }),
  stop: () => send({ command: "stop" }),
  allow: (scopes: AiScopes) =>
    send({
      command: "allow",
      scopes
    }),
  deny: () => send({ command: "deny" }),
  revoke: () => send({ command: "revoke" }),
  follow: (following: boolean) =>
    send({
      command: "follow",
      following
    }),
  setMode: (mode: AiMode) =>
    send({
      command: "mode",
      mode
    }),
  resetToken: () => send({ command: "resetToken" })
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useAiSession = (): AiSession => {
  const stored = useSyncExternalStore(subscribe, () => session);
  const { state } = useExtensionState();

  return stored.mode === "cloud" || state.native.connected ? stored : { ...stored, host: "unsupported" };
};