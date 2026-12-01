import { matchesPage } from "@nowly/presence-creator/creator-activity";
import { resolveCreatorActivity, type CreatorRuntimeActivity } from "@nowly/presence-creator/creator-runtime";
import { extractVariables } from "@/shared/creator/creator-dom";
import type { CreatorRunData } from "@/shared/types/presence";
import type { LocaleString as LongLocale } from "@nowly/locales";

declare const __CREATOR_DATA__: CreatorRunData & {
  locale: LongLocale;
};

type RuntimeContext = {
  settings: Record<string, unknown>;
  setActivity: (activity: CreatorRuntimeActivity) => void;
  clearActivity: () => void;
};

let currentPath = "";
let startedAtMs = Date.now();

const isEnabled = (value: unknown): boolean => value === true || value === "true";

const tick = (ctx: RuntimeContext): void => {
  const { draft, locale, logoUrl, iconUrl } = __CREATOR_DATA__;
  const { pathname, origin, href } = location;

  if (pathname !== currentPath) {
    currentPath = pathname;
    startedAtMs = Date.now();
  }

  const page = draft.pages.find((entry) => matchesPage(entry, pathname));
  const activity = resolveCreatorActivity(draft, pathname, extractVariables(page?.variables ?? [], document, href), locale, {
    nowMs: Date.now(),
    startedAtMs,
    pageUrl: `${origin}${pathname}`,
    assets: {
      logo: logoUrl,
      icon: iconUrl
    },
    showButtons: !("showButtons" in ctx.settings) || isEnabled(ctx.settings.showButtons),
    showBrowsing: isEnabled(ctx.settings.showBrowsing)
  });

  if (activity) ctx.setActivity(activity);
  else ctx.clearActivity();
};

export default { tick };