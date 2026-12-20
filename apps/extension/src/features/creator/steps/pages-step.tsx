import { useState } from "react";
import { RiAddLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { arrangePages, createFolder, createPage, isBlankPage, moveInPageTree, movePageToFolder } from "@nowly/presence-creator/creator-draft";
import type { CreatorDraft, CreatorFolder, CreatorPage } from "@nowly/presence-creator/creator-types";
import { Button } from "@/ui/button";
import { Group } from "@/ui/card";
import { Frame } from "@/ui/frame";
import { SwitchRow } from "@/ui/row";
import { FolderSheet } from "@/features/creator/pages/folder-sheet";
import { MoveToFolderSheet } from "@/features/creator/pages/move-to-folder-sheet";
import { PageEditor } from "@/features/creator/pages/page-editor";
import { PageTree } from "@/features/creator/pages/page-tree";
import { AddPageSheet } from "@/features/creator/pages/add-page-sheet";
import { ConfirmDeleteSheet } from "@/features/creator/pages/confirm-delete-sheet";
import { DuplicatePageSheet } from "@/features/creator/pages/duplicate-page-sheet";
import type { DraftUpdate } from "@/features/creator/use-draft-editor";

type PagesStepProps = {
  draft: CreatorDraft;
  update: DraftUpdate;
  editingId: string | null;
  onEdit: (id: string | null) => void;
};

export const PagesStep = ({ draft, update, editingId, onEdit }: PagesStepProps) => {
  const { t } = useI18n();
  const editing = draft.pages.find((page) => page.id === editingId);
  const siteName = draft.name.trim() || t("creator.untitled");
  const [duplicating, setDuplicating] = useState<CreatorPage | null>(null);
  const [folderSheet, setFolderSheet] = useState<{
    folder: CreatorFolder | null;
  } | null>(null);
  const [moving, setMoving] = useState<string | null>(null);
  const [adding, setAdding] = useState<CreatorPage | null>(null);
  const [deleting, setDeleting] = useState<CreatorPage | null>(null);

  const setPage = (page: CreatorPage) =>
    update((current) => ({
      ...current,
      pages: arrangePages(
        current.pages.map((item) => (item.id === page.id ? page : item)),
        current.folders
      )
    }));

  const addPage = (folderId?: string) => setAdding({ ...createPage(t("creator.pages.defaultName", { index: draft.pages.length + 1 })), folderId });

  const createAdded = (page: CreatorPage) => {
    update((current) => ({
      ...current,
      pages: arrangePages([...current.pages, page], current.folders)
    }));
    setAdding(null);
    onEdit(page.id);
  };

  const deletePage = (id: string) =>
    update((current) => ({
      ...current,
      pages: current.pages.filter((item) => item.id !== id)
    }));

  const requestDelete = (id: string) => {
    const page = draft.pages.find((item) => item.id === id);

    if (page && !isBlankPage(page)) setDeleting(page);
    else deletePage(id);
  };

  if (editing) return <PageEditor draft={draft} page={editing} onChange={setPage} />;

  const duplicate = (name: string) => {
    if (!duplicating) return;

    const copy = {
      ...structuredClone(duplicating),
      id: createPage(name).id,
      name
    };
    update((current) => ({
      ...current,
      pages: arrangePages(
        current.pages.flatMap((page) => (page.id === duplicating.id ? [page, copy] : [page])),
        current.folders
      )
    }));
    setDuplicating(null);
    onEdit(copy.id);
  };

  const moveTo = (id: string, folderId: string | undefined) =>
    update((current) => ({
      ...current,
      pages: movePageToFolder(current.pages, current.folders, id, folderId)
    }));

  const saveFolder = (name: string) =>
    update((current) => ({
      ...current,
      folders: folderSheet?.folder
        ? current.folders.map((entry) => (entry.id === folderSheet.folder?.id ? { ...entry, name } : entry))
        : [
            ...current.folders,
            createFolder(name)
          ]
    }));

  const deleteFolder = (id: string) =>
    update((current) => ({
      ...current,
      folders: current.folders.filter((entry) => entry.id !== id),
      pages: arrangePages(
        current.pages.map((page) => (page.folderId === id ? { ...page, folderId: undefined } : page)),
        current.folders.filter((entry) => entry.id !== id)
      )
    }));

  const browsing = (
    <SwitchRow
      title={t("creator.pages.browsing")}
      description={t("creator.pages.browsingHint", { name: siteName })}
      checked={draft.browsingFallback}
      label={t("creator.pages.browsing")}
      onChange={(checked) => update({ browsingFallback: checked })}
    />
  );
  const isEmpty = draft.pages.length === 0 && draft.folders.length === 0;

  return (
    <div className="flex flex-col gap-4">
      {draft.pages.length === 0 && draft.folders.length === 0 ? (
        <Frame
          empty
          padded={false}
          title={t("creator.pages.emptyTitle")}
          description={t("creator.pages.emptyDescription")}
          footerPadded={false}
          footer={<Group>{browsing}</Group>}
          action={
            <Button size="sm" icon={<RiAddLine className="size-3.5" />} onClick={() => addPage()}>
              {t("creator.pages.add")}
            </Button>
          }
        />
      ) : (
        <PageTree
          draft={draft}
          onMove={(dragged, target, place) => update((current) => ({ ...current, ...moveInPageTree(current, dragged, target, place) }))}
          onMoveToRoot={(id) => moveTo(id, undefined)}
          onAddPage={addPage}
          onAddFolder={() => setFolderSheet({ folder: null })}
          onOpen={onEdit}
          onMoveToFolder={setMoving}
          onDuplicate={setDuplicating}
          onDelete={requestDelete}
          onEditFolder={(folder) => setFolderSheet({ folder })}
          onDeleteFolder={deleteFolder}
        />
      )}
      {!isEmpty && <Group>{browsing}</Group>}
      <FolderSheet open={folderSheet !== null} folder={folderSheet?.folder ?? null} onSave={saveFolder} onClose={() => setFolderSheet(null)} />
      <AddPageSheet draft={draft} page={adding} onChange={setAdding} onCreate={createAdded} onClose={() => setAdding(null)} />
      <ConfirmDeleteSheet
        open={deleting !== null}
        title={t("creator.pages.deleteTitle", { name: deleting?.name || t("creator.untitled") })}
        description={t("creator.pages.deleteDescription")}
        onConfirm={() => deleting && deletePage(deleting.id)}
        onClose={() => setDeleting(null)}
      />
      <DuplicatePageSheet page={duplicating} onConfirm={duplicate} onClose={() => setDuplicating(null)} />
      <MoveToFolderSheet
        page={draft.pages.find((page) => page.id === moving) ?? null}
        folders={draft.folders}
        onMove={(folderId) => moving && moveTo(moving, folderId)}
        onClose={() => setMoving(null)}
      />
    </div>
  );
};