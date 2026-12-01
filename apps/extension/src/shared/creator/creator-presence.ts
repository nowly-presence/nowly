import { buildLocaleFiles, buildMetadata } from "@nowly/presence-creator/creator-files";
import { creatorSettings } from "@nowly/presence-creator/creator-runtime";
import type { CreatorDraft } from "@nowly/presence-creator/creator-types";
import type { CreatorRunData, PresenceMetadata, StoredPresence } from "@/shared/types/presence";

const SLUG_PREFIX = "local-";
const CREATOR_SLUG = /^local-[0-9a-f]{8}$/;

export type CreatorImages = Pick<CreatorRunData, "logoUrl" | "logoHash" | "iconUrl" | "iconHash">;

export const creatorSlug = (draftId: string): string => `${SLUG_PREFIX}${draftId}`;

export const isCreatorSlug = (slug: string): boolean => CREATOR_SLUG.test(slug);

export const creatorDraftId = (slug: string): string => slug.slice(SLUG_PREFIX.length);

export const isCreatorPresence = (
  presence: StoredPresence
): presence is StoredPresence & {
  creator: CreatorRunData;
} => presence.source === "creator" && Boolean(presence.creator);

const runnableDraft = (draft: CreatorDraft): CreatorDraft => ({
  ...draft,
  assets: { thumbnailRightsConfirmed: false },
  author: { name: "" },
  submission: undefined,
  sentSignature: undefined,
  pages: draft.pages.map((page) => ({
    ...page,
    variables: page.variables.map(({ sample: _sample, ...variable }) => variable)
  }))
});

export const buildCreatorPresence = (draft: CreatorDraft, images: CreatorImages, existing?: StoredPresence): StoredPresence => {
  const slug = creatorSlug(draft.id);
  const metadata: PresenceMetadata = {
    ...(buildMetadata(draft) as Omit<PresenceMetadata, "slug">),
    slug,
    settings: creatorSettings(draft),
    locales: buildLocaleFiles(draft),
    version: null
  };
  return {
    ...existing,
    metadata,
    release: {
      slug,
      version: String(draft.updatedAt),
      metadata,
      bundle: "",
      sha256: "",
      metadataHash: "",
      signature: "",
      signedAt: ""
    },
    creator: {
      draftId: draft.id,
      updatedAt: draft.updatedAt,
      draft: runnableDraft(draft),
      ...images
    },
    enabled: existing?.enabled ?? true,
    installedAt: existing?.installedAt ?? Date.now(),
    updatedAt: Date.now(),
    source: "creator"
  };
};