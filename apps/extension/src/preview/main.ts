import { previewParams } from "@/preview/preview-params";
import { loadNewYearSeen, NEW_YEAR_REPLAY_EVENT } from "@/shared/new-year";
import { installMockChrome } from "@/preview/mock-chrome";

await installMockChrome();
await import("@/entrypoints/sidepanel/main");

if (previewParams.newYear) {
  window.setTimeout(() => {
    void loadNewYearSeen().then((seen) => {
      if (!seen) window.dispatchEvent(new Event(NEW_YEAR_REPLAY_EVENT));
    });
  }, 2500);
}