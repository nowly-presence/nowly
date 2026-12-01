import { useEffect, useState } from "react";
import { creatorDraftId, isCreatorSlug } from "@/shared/creator/creator-presence";
import { CREATOR_DRAFTS_KEY, loadDrafts } from "@/shared/creator/creator-storage";
import { assetUrl, type PresenceAssetType } from "@/shared/presence-assets";

const localAsset = async (slug: string, type: PresenceAssetType): Promise<string | undefined> => (await loadDrafts())[creatorDraftId(slug)]?.assets[type];

export const useAssetUrl = (slug: string, type: PresenceAssetType): string | undefined => {
  const local = isCreatorSlug(slug);
  const [localUrl, setLocalUrl] = useState<string>();

  useEffect(() => {
    if (!local) return;

    const load = () => void localAsset(slug, type).then(setLocalUrl);
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "local" && CREATOR_DRAFTS_KEY in changes) load();
    };
    load();
    chrome.storage.onChanged.addListener(onChanged);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, [local, slug, type]);

  return local ? localUrl : assetUrl(slug, type);
};