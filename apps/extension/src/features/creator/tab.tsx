import { parseCreatorDraftFile } from "@/shared/creator/creator-draft-file";
import type { CreateTabActivities } from "@/components/shared/create-tab-slot";
import { useNav } from "@/hooks/navigation-provider";
import { CreatorHome } from "@/features/creator/home";
import { useCreatorDrafts } from "@/hooks/use-creator-drafts";
import { usePublishedCreations } from "@/hooks/use-published-creations";
import { presenceSlug } from "@nowly/presence-creator/creator-draft";
import { useCreatorHomeActions } from "@/features/creator/use-home-actions";

export const CreatorTab = ({ activities }: {
  activities: CreateTabActivities;
}) => {
  const { push } = useNav();
  const { list, ready, save, remove } = useCreatorDrafts();
  const { start, importDraft, exportDraft } = useCreatorHomeActions(save);
  const creations = usePublishedCreations();
  const known = new Set(list.map((draft) => presenceSlug(draft.name)));
  const published = creations.filter((creation) => !known.has(creation.slug));

  const open = (draftId: string) =>
    push({
      name: "creator",
      draftId
    });

  return (
    <CreatorHome
      drafts={list}
      published={published}
      onOpenPublished={(slug) =>
        push({
          name: "creator",
          presenceSlug: slug
        })
      }
      ready={ready}
      onCreate={() => void start().then(open)}
      onOpen={open}
      onDelete={(id) => void remove(id)}
      onImport={(file) => void file.text().then((text) => (parseCreatorDraftFile(text).ok ? importDraft(file) : activities.onImport(file)))}
      activities={activities}
      onExport={exportDraft}
    />
  );
};