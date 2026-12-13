import { useEffect, useRef } from "react";
import { dominantColor, processAsset } from "@/features/creator/creator-image";
import { useI18n } from "@/hooks/i18n-provider";
import type { CreatorSeed } from "@/shared/creator/creator-seed";
import type { CreatorDrafts } from "@/shared/creator/creator-storage";
import { LOCALE_LONG_MAP } from "@/shared/locales";
import { createDraft, PRESENCE_NAME_MAX_LENGTH } from "@nowly/presence-creator/creator-draft";
import type { CreatorDraft } from "@nowly/presence-creator/creator-types";

const seedImages = async (iconUrls: string[]) => {
  for (const url of iconUrls) {
    try {
      const response = await fetch(url);

      if (!response.ok) continue;

      const blob = await response.blob();

      const file = new File([blob], "icon", { type: blob.type });
      const [logo, icon] = await Promise.all([
        processAsset(file, "logo"),
        processAsset(file, "icon")
      ]);

      return { logo, icon };
    } catch {
      continue;
    }
  }

  return null;
};

export const useSeededDraft = ({ seed, drafts, ready, save, onLoaded }: {
  seed?: CreatorSeed;
  drafts: CreatorDrafts;
  ready: boolean;
  save: (draft: CreatorDraft) => Promise<void>;
  onLoaded: (id: string) => void;
}) => {
  const { locale } = useI18n();
  const started = useRef(false);

  useEffect(() => {
    if (!seed || !ready || started.current) return;

    started.current = true;

    const existing = Object.values(drafts).find((draft) => draft.domains.includes(seed.host));

    if (existing) return onLoaded(existing.id);

    void (async () => {
      const images = await seedImages(seed.iconUrls);

      const draft = createDraft(LOCALE_LONG_MAP[locale], seed.host);
      const color = seed.color ?? (images ? await dominantColor(images.logo.dataUrl) : null);
      const seeded: CreatorDraft = {
        ...draft,
        name: seed.name.slice(0, PRESENCE_NAME_MAX_LENGTH),
        color: color ?? draft.color,
        assets: images ? { ...draft.assets, logo: images.logo.dataUrl, icon: images.icon.dataUrl, iconTransparent: images.icon.transparent } : draft.assets
      };
      await save(seeded);
      onLoaded(seeded.id);
    })();
  }, [seed, drafts, ready, save, onLoaded, locale]);
};