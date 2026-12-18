import { useNav } from "@/hooks/navigation-provider";
import { CreatorHome } from "@/features/creator/creator-home";
import { useCreatorDrafts } from "@/hooks/use-creator-drafts";
import { usePublishedCreations } from "@/hooks/use-published-creations";
import { presenceSlug } from "@nowly/presence-creator/creator-draft";
import { useCreatorHomeActions } from "@/features/creator/use-creator-home-actions";

export const CreatorTab = () => {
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
      onImport={(file) => void importDraft(file)}
      onExport={exportDraft}
    />
  );
};