import "@/shared/validation-runtime";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PopupApp } from "@/entrypoints/popup/app";
import { BlockedView } from "@/features/blocked/blocked-view";
import { CosmeticsProvider } from "@/hooks/cosmetics-provider";
import { ExtensionStateProvider, useExtensionState } from "@/hooks/extension-state-provider";
import { FeatureFlagsProvider } from "@/hooks/feature-flags-provider";
import { I18nProvider } from "@/hooks/i18n-provider";
import { NavigationProvider } from "@/hooks/navigation-provider";
import { SeasonProvider } from "@/hooks/season-provider";
import { sendMessage } from "@/lib/messages";
import { ToastProvider } from "@/ui/toast";
import "@/entrypoints/popup/styles.css";

const rootElement = document.getElementById("root");

if (!rootElement) throw new Error("Missing #root element");

const PopupGate = () => {
  const { state } = useExtensionState();

  return state.extensionBlock.blocked ? <BlockedView /> : <PopupApp />;
};

const mount = () =>
  createRoot(rootElement).render(
    <StrictMode>
      <I18nProvider>
        <ExtensionStateProvider>
          <SeasonProvider>
            <FeatureFlagsProvider>
              <CosmeticsProvider>
                <NavigationProvider>
                  <ToastProvider>
                    <PopupGate />
                  </ToastProvider>
                </NavigationProvider>
              </CosmeticsProvider>
            </FeatureFlagsProvider>
          </SeasonProvider>
        </ExtensionStateProvider>
      </I18nProvider>
    </StrictMode>
  );

if (window.top === window) {
  mount();
} else {
  document.documentElement.dataset.framed = "";
  void sendMessage("CHECK_POPUP_FRAME", { key: window.location.hash.slice(1) })
    .then((allowed) => {
      if (!allowed) return;

      window.addEventListener("keydown", (event) => {
        if (event.key === "Escape") window.parent.postMessage({ nowlyPopup: "close" }, "*");
      });
      mount();
    })
    .catch(() => {});
}