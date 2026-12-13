import { checkDraftContent } from "@/background/services/content-rules-draft";
import { normalizeDraft } from "@nowly/presence-creator/creator-draft";
import { validateDraft } from "@nowly/presence-creator/creator-validation";
import type { CreatorDraft } from "@nowly/presence-creator/creator-types";
import { broadcastPresencesChanged, uninstallPresence } from "@/background/managers/presence-manager";
import { registerPresenceScript } from "@/background/runtime/presence-scripts";
import { addRuntimeLog } from "@/background/runtime-logs";
import { fetchSubmissionDetail } from "@/background/services/submission-api";
import { touchCustomAsset, uploadCustomAsset } from "@/background/services/custom-assets-api";
import { legalDocumentsPending } from "@/background/services/legal-documents";
import { getPresences, mutatePresences } from "@/background/storage/presences.store";
import { createSerialQueue } from "@/background/storage/serial-queue";
import { buildCreatorPresence, creatorSlug, isCreatorPresence, type CreatorImages } from "@/shared/creator/creator-presence";
import { CREATOR_DRAFTS_KEY, loadDrafts } from "@/shared/creator/creator-storage";
import { decodeImageDataUrl, sha256Hex } from "@/shared/custom-image";
import type { StoredPresence } from "@/shared/types";

const IMAGE_SLOTS = ["logo", "icon"] as const;
const DRAFT_ID_LENGTH = 8;

export type CreatorActivationResult = {
  ok: boolean;
  error?: string;
  imagesPending?: boolean;
};

const serialize = createSerialQueue();

const hasImages = (draft: CreatorDraft, images: CreatorImages): boolean => IMAGE_SLOTS.every((slot) => !draft.assets[slot] || Boolean(images[`${slot}Url`]));

const uploadImages = async (draft: CreatorDraft, previous: CreatorImages = {}): Promise<CreatorImages> => {
  const images: CreatorImages = {};

  for (const slot of IMAGE_SLOTS) {
    const dataUrl = draft.assets[slot];
    const decoded = dataUrl ? decodeImageDataUrl(dataUrl) : undefined;

    if (!decoded?.ok) continue;

    const hash = await sha256Hex(decoded.bytes);

    const known = previous[`${slot}Hash`] === hash ? previous[`${slot}Url`] : undefined;

    if (known) {
      images[`${slot}Url`] = known;
      images[`${slot}Hash`] = hash;
      continue;
    }

    if (await legalDocumentsPending()) continue;

    const uploaded = await uploadCustomAsset(hash, decoded.bytes, decoded.mime);

    if (!uploaded.ok) continue;

    images[`${slot}Url`] = uploaded.url;
    images[`${slot}Hash`] = hash;
  }

  return images;
};

const storePresence = (presence: StoredPresence, requireExisting: boolean): Promise<CreatorActivationResult> =>
  mutatePresences<CreatorActivationResult>(async (presences) => {
    const slug = presence.metadata.slug;
    const existing = presences[slug];

    if (requireExisting && !existing) return {
      changed: false,
      value: { ok: false }
    };

    const next = existing
      ? {
          ...presence,
          enabled: requireExisting ? existing.enabled : presence.enabled,
          installedAt: existing.installedAt,
          schedule: existing.schedule,
          snoozeUntil: existing.snoozeUntil
        }
      : presence;
    const result = next.enabled ? await registerPresenceScript(slug, next) : { ok: true };

    if (result.ok) presences[slug] = next;

    return {
      changed: result.ok,
      value: result
    };
  });

export const activateCreatorPresence = (draftId: string): Promise<CreatorActivationResult> =>
  serialize(async () => {
    const draft = (await loadDrafts())[draftId];

    if (!draft) return {
      ok: false,
      error: "DRAFT_NOT_FOUND"
    };
    if (validateDraft(draft).length > 0) return {
      ok: false,
      error: "DRAFT_INVALID"
    };
    if (!userScriptsAvailable()) return {
      ok: false,
      error: "USER_SCRIPTS_UNAVAILABLE"
    };

    const refused = await checkDraftContent(draft);

    if (refused) return {
      ok: false,
      error: refused
    };

    const existing = (await getPresences())[creatorSlug(draftId)];
    const images = await uploadImages(draft, existing?.creator);

    const result = await storePresence(
      {
        ...buildCreatorPresence(draft, images, existing),
        enabled: true
      },
      false
    );

    if (!result.ok) return result;

    broadcastPresencesChanged();
    return {
      ok: true,
      imagesPending: !hasImages(draft, images)
    };
  });

export const activateSubmissionTest = (
  submissionId: string
): Promise<
  CreatorActivationResult & {
    slug?: string;
  }
> =>
  serialize(async () => {
    if (!userScriptsAvailable()) return {
      ok: false,
      error: "USER_SCRIPTS_UNAVAILABLE"
    };

    const detail = await fetchSubmissionDetail(submissionId);

    if (!detail.ok) return {
      ok: false,
      error: detail.error
    };

    const { definition, assets, revision } = detail.data;

    if (!definition) return {
      ok: false,
      error: "DRAFT_INVALID"
    };

    const draftId = (await sha256Hex(new TextEncoder().encode(submissionId))).slice(0, DRAFT_ID_LENGTH);
    const draft = normalizeDraft({
      ...definition,
      id: draftId,
      createdAt: revision,
      updatedAt: revision,
      step: "review",
      assets: { thumbnailRightsConfirmed: false }
    });
    const slug = creatorSlug(draftId);
    const built = buildCreatorPresence(
      draft,
      {
        logoUrl: assets.logo,
        iconUrl: assets.icon
      },
      (await getPresences())[slug]
    );
    const result = await storePresence(
      {
        ...built,
        creator: built.creator && { ...built.creator, submissionId },
        enabled: true
      },
      false
    );

    if (!result.ok) return result;

    broadcastPresencesChanged();
    return {
      ok: true,
      slug
    };
  });

const userScriptsAvailable = (): boolean => "userScripts" in chrome && Boolean(chrome.userScripts);

const rebuild = async (draft: CreatorDraft, existing: StoredPresence, images: CreatorImages): Promise<void> => {
  const result = await storePresence(buildCreatorPresence(draft, images, existing), true);

  if (result.ok) broadcastPresencesChanged();
  else if (result.error) addRuntimeLog("error", "presence", "creator presence update failed", {
    slug: existing.metadata.slug,
    error: result.error
  });
};

export const followCreatorDrafts = (): Promise<void> =>
  serialize(async () => {
    const [drafts, presences] = await Promise.all([
      loadDrafts(),
      getPresences()
    ]);

    for (const [slug, presence] of Object.entries(presences)) {
      if (!isCreatorPresence(presence) || presence.creator.submissionId) continue;

      const draft = drafts[presence.creator.draftId];

      if (!draft) {
        await uninstallPresence({ slug });
        continue;
      }
      if (draft.updatedAt <= presence.creator.updatedAt || validateDraft(draft).length > 0) continue;

      await rebuild(draft, presence, await uploadImages(draft, presence.creator));
    }
  });

const keptAlive = async (images: CreatorImages): Promise<CreatorImages> => {
  const kept: CreatorImages = { ...images };

  for (const slot of IMAGE_SLOTS) {
    const hash = kept[`${slot}Hash`];

    if (!hash || (await legalDocumentsPending())) continue;

    const touched = await touchCustomAsset(hash);

    if (!touched.ok && (touched.status === 404 || touched.status === 410)) {
      delete kept[`${slot}Url`];
      delete kept[`${slot}Hash`];
    }
  }

  return kept;
};

export const refreshCreatorImages = (): Promise<void> =>
  serialize(async () => {
    const [drafts, presences] = await Promise.all([
      loadDrafts(),
      getPresences()
    ]);

    for (const presence of Object.values(presences)) {
      if (!isCreatorPresence(presence) || presence.creator.submissionId) continue;

      const draft = drafts[presence.creator.draftId];

      if (!draft || draft.updatedAt !== presence.creator.updatedAt) continue;

      const images = await uploadImages(draft, await keptAlive(presence.creator));

      if (IMAGE_SLOTS.every((slot) => images[`${slot}Url`] === presence.creator[`${slot}Url`])) continue;

      await rebuild(draft, presence, images);
    }
  });

export const registerCreatorPresenceFollow = (): void => {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && CREATOR_DRAFTS_KEY in changes) void followCreatorDrafts().catch(() => {});
  });
};