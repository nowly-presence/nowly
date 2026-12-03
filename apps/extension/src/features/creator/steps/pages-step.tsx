import { useState } from "react";
import { RiAddLine, RiArrowDownSLine, RiArrowRightSLine, RiDeleteBinLine, RiEditLine, RiFolderLine, RiPagesLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { arrangePages, createFolder, createPage, FOLDERS_MAX, movePageToFolder, pageSegments, type PageSegment } from "@nowly/presence-creator/creator-draft";
import type { CreatorDraft, CreatorFolder, CreatorPage } from "@nowly/presence-creator/creator-types";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";
import { Group } from "@/ui/card";
import { EmptyState } from "@/ui/empty-state";
import { SwitchRow } from "@/ui/row";
import { SortableList, type DragPoint } from "@/ui/sortable-list";
import { FolderSheet } from "@/features/creator/pages/folder-sheet";
import { MoveToFolderSheet } from "@/features/creator/pages/move-to-folder-sheet";
import { PageEditor } from "@/features/creator/pages/page-editor";
import { useMatchLabel } from "@/features/creator/pages/page-match-label";
import type { DraftUpdate } from "@/features/creator/use-draft-editor";

const NO_FOLDER = "none";

type PagesStepProps = {
  draft: CreatorDraft;
  update: DraftUpdate;
  editingId: string | null;
  onEdit: (id: string | null) => void;
};

export const PagesStep = ({ draft, update, editingId, onEdit }: PagesStepProps) => {
  const { t } = useI18n();
  const matchLabel = useMatchLabel();
  const editing = draft.pages.find((page) => page.id === editingId);
  const siteName = draft.name.trim() || t("creator.untitled");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [folderSheet, setFolderSheet] = useState<{
    folder: CreatorFolder | null;
  } | null>(null);
  const [moving, setMoving] = useState<string | null>(null);
  const [dropZone, setDropZone] = useState<string | null>(null);

  const setPage = (page: CreatorPage) =>
    update((current) => ({
      ...current,
      pages: current.pages.map((item) => (item.id === page.id ? page : item))
    }));

  const addPage = () => {
    const page = createPage(t("creator.pages.defaultName", { index: draft.pages.length + 1 }));
    update((current) => ({
      ...current,
      pages: [...current.pages, page]
    }));
    onEdit(page.id);
  };

  if (editing) return <PageEditor draft={draft} page={editing} onChange={setPage} />;

  const segments = pageSegments(draft);

  const reorder = (segment: PageSegment, next: CreatorPage[]) =>
    update((current) => ({
      ...current,
      pages: pageSegments(current).flatMap((entry) =>
        entry.folder?.id === segment.folder?.id && entry.pages[0]?.id === segment.pages[0]?.id ? next : entry.pages
      )
    }));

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

  const toggle = (id: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const zoneAt = (point: DragPoint): string | null => {
    const hit = document.elementsFromPoint(point.x, point.y).find((element) => !element.closest("[data-dragging]") && element.closest("[data-folder-drop]"));
    return hit?.closest<HTMLElement>("[data-folder-drop]")?.dataset.folderDrop ?? null;
  };

  const list = (segment: PageSegment) => (
    <SortableList
      items={segment.pages}
      getKey={(page) => page.id}
      label={t("creator.pages.listLabel")}
      itemLabel={(page) => page.name || t("creator.untitled")}
      onReorder={(next) => reorder(segment, next)}
      onActivate={(page) => onEdit(page.id)}
      onDragPoint={(_, point) => setDropZone(point ? zoneAt(point) : null)}
      onDropOutside={(page, point) => {
        const zone = zoneAt(point);

        if (!zone || zone === (page.folderId ?? NO_FOLDER)) return false;

        moveTo(page.id, zone === NO_FOLDER ? undefined : zone);
        return true;
      }}
      renderItem={(page) => (
        <>
          <span className="flex min-w-0 flex-1 flex-col py-1">
            <span className="truncate text-label-lg font-medium">{page.name || t("creator.untitled")}</span>
            <span className="truncate text-label-md text-muted">
              {t("creator.pages.summary", {
                match: matchLabel(page),
                count: page.variables.length
              })}
            </span>
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("creator.folders.move", { name: page.name || t("creator.untitled") })}
            onClick={() => setMoving(page.id)}
          >
            <RiFolderLine className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("creator.pages.delete", { name: page.name || t("creator.untitled") })}
            onClick={() =>
              update((current) => ({
                ...current,
                pages: current.pages.filter((item) => item.id !== page.id)
              }))
            }
          >
            <RiDeleteBinLine className="size-4" />
          </Button>
        </>
      )}
    />
  );

  return (
    <div data-folder-drop={NO_FOLDER} className="flex flex-col gap-4">
      {draft.pages.length === 0 && draft.folders.length === 0 ? (
        <Group>
          <EmptyState
            icon={<RiPagesLine className="size-5" />}
            title={t("creator.pages.emptyTitle")}
            description={t("creator.pages.emptyDescription")}
            action={
              <Button icon={<RiAddLine className="size-4" />} onClick={addPage}>
                {t("creator.pages.add")}
              </Button>
            }
          />
        </Group>
      ) : (
        segments.map((segment) => {
          const { folder } = segment;

          if (!folder) return (
            <div key={`pages:${segment.pages[0].id}`}>
              {list(segment)}
            </div>
          );

          const closed = collapsed.has(folder.id);
          return (
            <div
              key={folder.id}
              data-folder-drop={folder.id}
              className={cn("flex flex-col gap-2 rounded-lg transition-colors", dropZone === folder.id && "bg-primary-soft ring-1 ring-primary")}
            >
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-expanded={!closed}
                  aria-label={t("creator.folders.toggle", { name: folder.name })}
                  onClick={() => toggle(folder.id)}
                  className="flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-md px-1 text-left hover:bg-hover"
                >
                  {closed ? <RiArrowRightSLine className="size-4 shrink-0 text-muted" /> : <RiArrowDownSLine className="size-4 shrink-0 text-muted" />}
                  <RiFolderLine className="size-4 shrink-0 text-muted" />
                  <span className="truncate text-label-lg font-medium">{folder.name}</span>
                  <span className="text-label-md text-muted">{segment.pages.length}</span>
                </button>
                <Button variant="ghost" size="icon" aria-label={t("creator.folders.edit", { name: folder.name })} onClick={() => setFolderSheet({ folder })}>
                  <RiEditLine className="size-4" />
                </Button>
              </div>
              {!closed && (
                <div className="ml-2 border-l-2 border-line pl-3">
                  {segment.pages.length === 0 ? <p className="py-2 text-label-md text-muted">{t("creator.folders.empty")}</p> : list(segment)}
                </div>
              )}
            </div>
          );
        })
      )}
      {(draft.pages.length > 0 || draft.folders.length > 0) && (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" icon={<RiAddLine className="size-4" />} onClick={addPage}>
            {t("creator.pages.add")}
          </Button>
          <Button
            variant="secondary"
            icon={<RiFolderLine className="size-4" />}
            disabled={draft.folders.length >= FOLDERS_MAX}
            onClick={() => setFolderSheet({ folder: null })}
          >
            {t("creator.folders.add")}
          </Button>
        </div>
      )}
      {draft.pages.length > 1 && <p className="px-1 text-label-md text-muted">{t("creator.pages.orderHint")}</p>}
      <Group>
        <SwitchRow
          title={t("creator.pages.browsing")}
          description={t("creator.pages.browsingHint", { name: siteName })}
          checked={draft.browsingFallback}
          label={t("creator.pages.browsing")}
          onChange={(checked) => update({ browsingFallback: checked })}
        />
      </Group>
      <FolderSheet
        open={folderSheet !== null}
        folder={folderSheet?.folder ?? null}
        onSave={saveFolder}
        onDelete={() => folderSheet?.folder && deleteFolder(folderSheet.folder.id)}
        onClose={() => setFolderSheet(null)}
      />
      <MoveToFolderSheet
        page={draft.pages.find((page) => page.id === moving) ?? null}
        folders={draft.folders}
        onMove={(folderId) => moving && moveTo(moving, folderId)}
        onClose={() => setMoving(null)}
      />
    </div>
  );
};