import { SUPPORTED_LOCALES } from "@nowly/locales";
import { createDraft, touch } from "@nowly/presence-creator/creator-draft";
import { findCreatorTool, runCreatorTool } from "@nowly/presence-creator/creator-tools";
import type { CreatorDraft } from "@nowly/presence-creator/creator-types";
import type { CreatorAssetKind } from "@/shared/creator/asset-specs";
import { validateDraft } from "@nowly/presence-creator/creator-validation";
import { z } from "zod";
import { handleCreatorProbePage } from "@/background/router/handlers/creator.handlers";
import { fitAsset } from "@/background/services/builder/asset-fit";
import { isActivityTool, runActivityTool } from "@/background/services/builder/activity-tools";
import { isPageTool, runPageTool } from "@/background/services/builder/page-tools";
import { createSerialQueue } from "@/background/storage/serial-queue";
import { AI_PRESENCE_TOOLS, operations, presenceId } from "@/shared/builder/catalog";
import { AI_GUIDE } from "@/shared/builder/guide";
import { loadDrafts, saveDraft, sortedDrafts } from "@/shared/creator/creator-storage";
import { pagePasses, pageTestStatus, testableUrl } from "@/shared/creator/page-test";

export type AiToolResult = {
  ok: true;
  summary: string;
  data?: unknown;
  image?: string;
} | {
  ok: false;
  error: string;
};

const queue = createSerialQueue();

const describeDraft = ({ assets, sentSignature: _signature, review: _review, ...draft }: CreatorDraft) => ({
  ...draft,
  assets: {
    thumbnail: Boolean(assets.thumbnail),
    logo: Boolean(assets.logo),
    icon: Boolean(assets.icon),
    iconTransparent: assets.iconTransparent,
    thumbnailRightsConfirmed: assets.thumbnailRightsConfirmed
  }
});

const failure = (error: string): AiToolResult => ({
  ok: false,
  error
});

const withDraft = async (id: string, change: (draft: CreatorDraft) => {
  draft?: CreatorDraft;
  result: AiToolResult;
}): Promise<AiToolResult> => {
  const draft = (await loadDrafts())[id];

  if (!draft) return failure(`No draft "${id}". Use list_presences.`);

  const { draft: next, result } = change(draft);

  if (next && result.ok) await saveDraft(next);

  return result;
};

const applyOps = (draft: CreatorDraft, ops: z.output<typeof operations>): {
  draft?: CreatorDraft;
  result: AiToolResult;
} => {
  let current = draft;
  const done: string[] = [];

  for (const [index, op] of ops.entries()) {
    if (!findCreatorTool(op.tool)) return {
      result: failure(`Op ${index + 1}: unknown tool "${op.tool}".`)
    };

    const outcome = runCreatorTool(current, op.tool, op.input);

    if ("error" in outcome) return {
      result: failure(`Op ${index + 1} (${op.tool}): ${outcome.error}. Nothing was changed.`)
    };

    current = outcome.draft;
    done.push(`${op.tool}: ${outcome.summary}`);
  }

  return {
    draft: current,
    result: {
      ok: true,
      summary: `${ops.length} ops applied`,
      data: done
    }
  };
};

const testPresence = async (id: string): Promise<AiToolResult> => {
  const draft = (await loadDrafts())[id];

  if (!draft) return failure(`No draft "${id}". Use list_presences.`);

  const results: Record<string, "passed" | "failed"> = {};

  for (const page of draft.pages) {
    const url = testableUrl(draft, page);

    if (!url) continue;

    const response = await handleCreatorProbePage(
      {
        url,
        variables: page.variables
      },
      {}
    );
    results[page.id] = response.ok && pagePasses(draft, page, response.extraction) ? "passed" : "failed";
  }

  const latest = (await loadDrafts())[id] ?? draft;
  const next: CreatorDraft = {
    ...latest,
    test: {
      runs: (latest.test?.runs ?? 0) + 1,
      pages: { ...latest.test?.pages, ...results }
    }
  };
  await saveDraft(next);

  const report = next.pages.map((page) => ({
    page: page.name,
    status: pageTestStatus(next, page)
  }));

  const passed = report.filter((entry) => entry.status === "passed").length;
  return {
    ok: true,
    summary: `${passed}/${report.length} pages passed`,
    data: report
  };
};

export type OpReporter = (
  op: {
    tool: string;
    input: Record<string, unknown>;
  },
  total: number
) => Promise<void>;

const runPresenceTool = async (name: keyof typeof AI_PRESENCE_TOOLS, raw: unknown, onOp?: OpReporter): Promise<AiToolResult> => {
  const parsed = AI_PRESENCE_TOOLS[name].input.safeParse(raw);

  if (!parsed.success) return failure(parsed.error.issues.map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`).join("; "));

  const input: Record<string, unknown> = parsed.data;

  switch (name) {
    case "get_started":
      return {
        ok: true,
        summary: "guide",
        data: AI_GUIDE
      };
    case "list_presences": {
      const drafts = sortedDrafts(await loadDrafts());
      return {
        ok: true,
        summary: `${drafts.length} drafts`,
        data: drafts.map((draft) => ({
          id: draft.id,
          name: draft.name,
          pages: draft.pages.length,
          updatedAt: draft.updatedAt
        }))
      };
    }
    case "get_presence":
      return withDraft(String(input.presenceId), (draft) => ({
        result: {
          ok: true,
          summary: draft.name || "Untitled",
          data: describeDraft(draft)
        }
      }));
    case "set_presence_image": {
      const kind = input.kind as CreatorAssetKind;
      const url = typeof input.url === "string" ? input.url : undefined;
      const fitted = url
        ? await fitAsset(url, kind).catch((error: unknown) => (error instanceof Error ? error : new Error("Could not read the image.")))
        : null;

      if (fitted instanceof Error) return failure(fitted.message);

      return withDraft(String(input.presenceId), (draft) => {
        const assets = {
          ...draft.assets,
          [kind]: fitted?.dataUrl,
          ...(kind === "icon" ? { iconTransparent: fitted?.transparent } : {})
        };
        return {
          draft: touch({ ...draft, assets }),
          result: {
            ok: true,
            summary: `${kind} ${fitted ? "set" : "removed"}`,
            ...(kind === "icon" && fitted && !fitted.transparent
              ? { data: "The icon has no transparent edge: Discord shows it best on a transparent background." }
              : {})
          }
        };
      });
    }
    case "stop_follow":
      return {
        ok: true,
        summary: "follow stopped"
      };
    case "validate_presence":
      return withDraft(String(input.presenceId), (draft) => {
        const issues = validateDraft(draft);
        return {
          result: {
            ok: true,
            summary: `${issues.length} issues`,
            data: issues
          }
        };
      });
    case "test_presence":
      return testPresence(String(input.presenceId));
    case "create_presence": {
      const created = createDraft(z.enum(SUPPORTED_LOCALES).parse(input.locale));
      const named = typeof input.name === "string" && input.name ? runCreatorTool(created, "set_name", { name: input.name }) : { draft: created, summary: "" };

      if ("error" in named) return failure(named.error);

      await saveDraft({
        ...named.draft,
        translationMode: "manual",
        locales: [...new Set([named.draft.baseLocale, "en-US" as const])]
      });
      return {
        ok: true,
        summary: named.draft.name || "Untitled",
        data: { id: named.draft.id }
      };
    }
    case "apply_ops": {
      const id = String(input.presenceId);
      const ops = operations.parse(input.ops);

      if (!onOp) return withDraft(id, (draft) => applyOps(draft, ops));

      const checked = await withDraft(id, (draft) => ({ result: applyOps(draft, ops).result }));

      if (!checked.ok) return checked;

      for (const op of ops) {
        await withDraft(id, (draft) => {
          const outcome = runCreatorTool(draft, op.tool, op.input);
          return "error" in outcome
            ? { result: failure(outcome.error) }
            : {
                draft: outcome.draft,
                result: {
                  ok: true,
                  summary: outcome.summary
                }
              };
        });
        await onOp(
          {
            tool: op.tool,
            input: {
              presenceId: id,
              ...op.input
            }
          },
          ops.length
        );
      }

      return checked;
    }
  }
};

const isPresenceTool = (name: string): name is keyof typeof AI_PRESENCE_TOOLS => name in AI_PRESENCE_TOOLS;

export const runAiTool = (name: string, raw: unknown, onOp?: OpReporter): Promise<AiToolResult> =>
  queue(async () => {
    if (isPresenceTool(name)) return runPresenceTool(name, raw, onOp);

    if (isActivityTool(name)) return runActivityTool(name, raw);

    if (isPageTool(name)) return runPageTool(name, raw);

    if (!findCreatorTool(name)) return failure(`Unknown tool "${name}".`);

    const parsed = z.object({ presenceId }).loose().safeParse(raw);

    if (!parsed.success) return failure("presenceId: required. Use list_presences.");

    const { presenceId: id, ...input } = parsed.data;
    return withDraft(id, (draft) => {
      const outcome = runCreatorTool(draft, name, input);
      return "error" in outcome
        ? { result: failure(outcome.error) }
        : {
            draft: outcome.draft,
            result: {
              ok: true,
              summary: outcome.summary
            }
          };
    });
  });