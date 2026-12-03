import { App } from "@/entrypoints/sidepanel/app";
import { BlockedView } from "@/features/blocked/blocked-view";
import { useExtensionState } from "@/hooks/extension-state-provider";

export const BlockGate = () => {
  const { state } = useExtensionState();
  return state.extensionBlock.blocked ? <BlockedView /> : <App />;
};