import "@/shared/validation-runtime";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BlockGate } from "@/entrypoints/sidepanel/block-gate";
import { UnavailableView } from "@/features/unavailable/unavailable-view";
import { FilesPage } from "@/features/creator/review/files-page";
import { DeveloperPage } from "@/features/ai-builder/developer-page";
import { isFirefoxMobile } from "@/shared/platform";
import { ToastProvider } from "@/ui/toast";
import { I18nProvider } from "@/hooks/i18n-provider";
import { NavigationProvider } from "@/hooks/navigation-provider";
import { ExtensionStateProvider } from "@/hooks/extension-state-provider";
import { SeasonProvider } from "@/hooks/season-provider";
import { CosmeticsProvider } from "@/hooks/cosmetics-provider";
import { FeatureFlagsProvider } from "@/hooks/feature-flags-provider";
import "@/entrypoints/sidepanel/styles.css";

const rootElement = document.getElementById("root");

if (!rootElement) throw new Error("Missing #root element");

const root = createRoot(rootElement);
const filesDraftId = new URLSearchParams(window.location.search).get("files");
const developerPage = new URLSearchParams(window.location.search).get("developer") === "1";

if (developerPage) {
  root.render(
    <StrictMode>
      <I18nProvider>
        <ExtensionStateProvider>
          <DeveloperPage />
        </ExtensionStateProvider>
      </I18nProvider>
    </StrictMode>
  );
} else if (filesDraftId) {
  root.render(
    <StrictMode>
      <I18nProvider>
        <ExtensionStateProvider>
          <FilesPage id={filesDraftId} />
        </ExtensionStateProvider>
      </I18nProvider>
    </StrictMode>
  );
} else if (isFirefoxMobile()) {
  root.render(
    <StrictMode>
      <I18nProvider>
        <UnavailableView />
      </I18nProvider>
    </StrictMode>
  );
} else {
  root.render(
    <StrictMode>
      <I18nProvider>
        <ExtensionStateProvider>
          <SeasonProvider>
            <FeatureFlagsProvider>
              <CosmeticsProvider>
                <NavigationProvider>
                  <ToastProvider>
                    <BlockGate />
                  </ToastProvider>
                </NavigationProvider>
              </CosmeticsProvider>
            </FeatureFlagsProvider>
          </SeasonProvider>
        </ExtensionStateProvider>
      </I18nProvider>
    </StrictMode>
  );
}