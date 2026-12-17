import { RiPuzzle2Line } from "@remixicon/react";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav } from "@/hooks/navigation-provider";
import { usePresenceActions } from "@/hooks/use-presence-actions";
import { presenceStatus } from "@/lib/presence-status";
import { broadcastSlugs } from "@/shared/broadcast";
import { creatorSlug } from "@/shared/creator/creator-presence";
import type { CreatorDraft } from "@nowly/presence-creator/creator-types";
import { Badge } from "@/ui/badge";
import { Row } from "@/ui/row";
import { PresenceListRow } from "@/features/activity/presence-list-row";
import { statusText } from "@/features/activity/presence-status-text";

export const CreatorDraftRows = ({ drafts, detectedSlugs, now }: {
  drafts: CreatorDraft[];
  detectedSlugs: Set<string>;
  now: number;
}) => {
  const { state } = useExtensionState();
  const { t, locale } = useI18n();
  const { push } = useNav();
  const actions = usePresenceActions();

  return drafts.map((draft) => {
    const slug = creatorSlug(draft.id);
    const stored = state.presences[slug];

    if (stored) {
      const status = presenceStatus(slug, stored, state.settings, {
        liveSlugs: broadcastSlugs(state.activity),
        detectedSlugs,
        now
      });
      return (
        <PresenceListRow
          key={draft.id}
          slug={slug}
          stored={stored}
          status={status}
          line={statusText(status, stored, t, locale)}
          hasUpdate={false}
          onOpen={() =>
            push({
              name: "presence",
              slug
            })
          }
          onToggle={(enabled) => void actions.toggle(slug, enabled)}
        />
      );
    }

    const image = draft.assets.icon ?? draft.assets.logo;
    return (
      <Row
        key={draft.id}
        onClick={() =>
          push({
            name: "creator",
            draftId: draft.id
          })
        }
        leading={
          image ? (
            <img src={image} alt="" className="size-9 rounded-md object-cover" />
          ) : (
            <span className="flex size-9 items-center justify-center rounded-md bg-hover text-muted">
              <RiPuzzle2Line className="size-4" />
            </span>
          )
        }
        title={
          <span className="flex items-center gap-2">
            <span className="truncate">{draft.name.trim() || t("creator.untitled")}</span>
            <Badge tone="outline">{t("creator.local.badge")}</Badge>
          </span>
        }
        description={t("creator.local.incomplete")}
        chevron
      />
    );
  });
};