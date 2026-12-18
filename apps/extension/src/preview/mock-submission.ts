import type { SubmissionDetail, SubmissionResult } from "@/shared/creator/submission-types";
import type { MockHandlers } from "@/preview/mock-handlers";
import { creatorDefinition } from "@nowly/presence-creator/creator-export";
import { sampleCreatorDraft } from "@nowly/presence-creator/creator-fixtures";

const DAY_MS = 86_400_000;
const PREVIEW_SUBMISSION_ID = "0123456789abcdef01234567";

const PREVIEW_IMAGE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="#0891b2"/></svg>')}`;

const ok = <T>(data: T): SubmissionResult<T> => ({
  ok: true,
  data
});

const previewDetail = (): SubmissionDetail => {
  const definition = creatorDefinition(sampleCreatorDraft());
  return {
    id: PREVIEW_SUBMISSION_ID,
    slug: "example-tube",
    kind: "update",
    status: "submitted",
    revision: 2,
    author: {
      id: "author",
      name: "Nolo Fan"
    },
    definition,
    assets: {},
    revisions: [
      {
        number: 2,
        changes: [
          {
            field: "description",
            kind: "changed"
          },
          {
            field: "page.details",
            page: definition.pages[0]?.name,
            kind: "changed"
          }
        ],
        createdAt: Date.now() - DAY_MS
      }
    ],
    reviews: [
      {
        id: "review-1",
        revision: 1,
        reviewer: {
          id: "mod",
          name: "Moderator"
        },
        verdict: "request_changes",
        message: "A couple of texts are too long.",
        comments: [
          {
            field: "page.details",
            page: definition.pages[0]?.name,
            message: "Keep it under 40 characters."
          }
        ],
        definition: null,
        createdAt: Date.now() - 2 * DAY_MS
      }
    ],
    history: []
  };
};

export const createMockSubmissionHandlers = (): MockHandlers => ({
  SUBMISSION_GET_DETAIL: () => ok(previewDetail()),
  CREATOR_PROBE_PUBLISHED: () => 1,
  CREATOR_LIST_PUBLISHED: () => [],
  CREATOR_LOAD_PUBLISHED: () => {
    const draft = sampleCreatorDraft();
    return {
      ok: true,
      revision: 1,
      draft: {
        ...draft,
        step: "review",
        baseRevision: 1,
        assets: {
          ...draft.assets,
          thumbnail: PREVIEW_IMAGE,
          logo: PREVIEW_IMAGE,
          icon: PREVIEW_IMAGE
        }
      }
    };
  }
});