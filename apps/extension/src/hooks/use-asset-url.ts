import { useEffect, useState } from "react";
import { creatorDraftId, isCreatorSlug } from "@/shared/creator/creator-presence";
import { CREATOR_DRAFTS_KEY, loadDrafts } from "@/shared/creator/creator-storage";
import { assetUrl, type PresenceAssetType } from "@/shared/presence-assets";
import type { InstalledPresences } from "@/shared/types";

const PRESENCES_KEY = "presences";

const localAsset = async (slug: string, type: PresenceAssetType): Promise<string | undefined> => {
  const draft = (await loadDrafts())[creatorDraftId(slug)];

  if (draft) return draft.assets[type];
  if (type === "thumbnail") return undefined;

  const presences = (await chrome.storage.local.get(PRESENCES_KEY))[PRESENCES_KEY] as InstalledPresences | undefined;
  return presences?.[slug]?.creator?.[`${type}Url`];
};

export const useAssetUrl = (slug: string, type: PresenceAssetType): string | undefined => {
  const local = isCreatorSlug(slug);
  const [localUrl, setLocalUrl] = useState<string>();

  useEffect(() => {
    if (!local) return;

    const load = () => void localAsset(slug, type).then(setLocalUrl);
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "local" && (CREATOR_DRAFTS_KEY in changes || PRESENCES_KEY in changes)) load();
    };
    load();
    chrome.storage.onChanged.addListener(onChanged);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, [local, slug, type]);

  return local ? localUrl : assetUrl(slug, type);
};