import { getEffectiveApiUrl } from "@/background/services/api-state";
import { fetchSubmissionDetail } from "@/background/services/submission-api";
import { getAccount } from "@/background/storage/account.store";
import { loadDrafts, saveDraft } from "@/shared/creator/creator-storage";
import { creatorId, normalizeDraft } from "@nowly/presence-creator/creator-draft";
import type { CreatorDefinition } from "@nowly/presence-creator/creator-schema";

const BASE64_CHUNK = 0x8000;

const fetchDataUrl = async (url: string | undefined): Promise<string | undefined> => {
  if (!url) return undefined;

  try {
    const response = await fetch(url, { cache: "no-store" });

    if (!response.ok) return undefined;

    const bytes = new Uint8Array(await response.arrayBuffer());
    let binary = "";

    for (let index = 0; index < bytes.length; index += BASE64_CHUNK) binary += String.fromCharCode(...bytes.subarray(index, index + BASE64_CHUNK));

    return `data:${response.headers.get("Content-Type")?.split(";")[0] || "image/png"};base64,${btoa(binary)}`;
  } catch {
    return undefined;
  }
};

export const openSubmissionForReview = async (submissionId: string): Promise<{
  ok: boolean;
  error?: string;
}> => {
  const detail = await fetchSubmissionDetail(submissionId);

  if (!detail.ok) return {
    ok: false,
    error: detail.error
  };

  const { definition, assets, revision, baseRevision } = detail.data;

  if (!definition) return {
    ok: false,
    error: "DRAFT_INVALID"
  };

  const opened = Object.values(await loadDrafts()).find((draft) => draft.review?.submissionId === submissionId && draft.review.revision === revision);

  if (opened) return {
    ok: true
  };

  const [thumbnail, logo, icon] = await Promise.all([
    fetchDataUrl(assets.thumbnail),
    fetchDataUrl(assets.logo),
    fetchDataUrl(assets.icon)
  ]);

  const now = Date.now();
  await saveDraft(
    normalizeDraft({
      ...definition,
      id: creatorId(),
      createdAt: now,
      updatedAt: now,
      step: "review",
      baseRevision,
      review: { submissionId, revision },
      assets: {
        thumbnail,
        logo,
        icon,
        iconTransparent: true,
        thumbnailRightsConfirmed: true
      }
    })
  );
  return {
    ok: true
  };
};

export const sendProposal = async (input: {
  submissionId: string;
  revision: number;
  message: string;
  definition: CreatorDefinition;
}): Promise<{
  ok: boolean;
}> => {
  const account = await getAccount();

  if (!account) return {
    ok: false
  };

  try {
    const response = await fetch(`${getEffectiveApiUrl()}/presence-submissions/${encodeURIComponent(input.submissionId)}/proposals`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${account.token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        revision: input.revision,
        message: input.message,
        definition: input.definition
      })
    });
    return {
      ok: response.ok
    };
  } catch {
    return {
      ok: false
    };
  }
};