import { checkContent } from "@/background/services/content-rules";
import type { ContentRefusal } from "@nowly/shared/content-rules";
import { presenceSlug } from "@nowly/presence-creator/creator-draft";
import type { CreatorDraft } from "@nowly/presence-creator/creator-types";

export const checkDraftContent = (draft: CreatorDraft): Promise<ContentRefusal | null> =>
  checkContent({
    discordAppId: draft.discordAppId,
    domains: draft.domains,
    updatedSlug: draft.baseRevision === undefined ? undefined : presenceSlug(draft.name)
  });