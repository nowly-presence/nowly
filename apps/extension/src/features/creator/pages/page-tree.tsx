import { useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { RiAddLine, RiArrowRightSLine, RiDraggable, RiDeleteBinLine, RiEditLine, RiFolderAddLine, RiMoreLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { FOLDERS_MAX, pageSegments, type PageDropPlace, type PageTreeRef } from "@nowly/presence-creator/creator-draft";
import type { CreatorDraft, CreatorFolder, CreatorPage } from "@nowly/presence-creator/creator-types";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";
import { Frame } from "@/ui/frame";
import { MenuButton } from "@/ui/menu-button";
import { useMatchLabel } from "@/features/creator/pages/page-match-label";

type Drop = {
  target: PageTreeRef;
  place: PageDropPlace;
};

type PageTreeProps = {
  draft: CreatorDraft;
  onMove: (dragged: PageTreeRef, target: PageTreeRef, place: PageDropPlace) => void;
  onMoveToRoot: (id: string) => void;
  onAddPage: (folderId?: string) => void;
  onAddFolder: () => void;
  onOpen: (id: string) => void;
  onMoveToFolder: (id: string) => void;
  onDuplicate: (page: CreatorPage) => void;
  onDelete: (id: string) => void;
  onEditFolder: (folder: CreatorFolder) => void;
  onDeleteFolder: (id: string) => void;
};

const ratioIn = (event: DragEvent<HTMLElement>): number => {
  const rect = event.currentTarget.getBoundingClientRect();
  return (event.clientY - rect.top) / rect.height;
};

const DropLine = ({ place }: { place: PageDropPlace | undefined }) =>
  place === "before" || place === "after" ? (
    <span aria-hidden className={cn("pointer-events-none absolute inset-x-0 z-10 h-0.5 rounded-full bg-primary", place === "before" ? "top-0" : "bottom-0")} />
  ) : null;

export const PageTree =
  ({ draft, onMove, onMoveToRoot, onAddPage, onAddFolder, onOpen, onMoveToFolder, onDuplicate, onDelete, onEditFolder, onDeleteFolder }: PageTreeProps) => {
    const { t } = useI18n();
    const matchLabel = useMatchLabel();
    const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
    const [drop, setDrop] = useState<Drop | null>(null);
    const menus = useRef(
      new Map<
        string,
        {
          current: ((x: number, y: number) => void) | null;
        }
      >()
    );
    const menuFor = (id: string) => {
      const known = menus.current.get(id);

      if (known) return known;

      const created = { current: null };
      menus.current.set(id, created);
      return created;
    };
    const dragged = useRef<PageTreeRef | null>(null);

    const segments = pageSegments(draft);
    const ordered = segments.flatMap((segment) => segment.pages);
    const loose = ordered.filter((page) => !page.folderId);
    const folderRefs = draft.folders.map((folder): PageTreeRef => ({
      kind: "folder",
      id: folder.id
    }));

    const placeFor = (ref: PageTreeRef): PageDropPlace | undefined => (drop?.target.kind === ref.kind && drop.target.id === ref.id ? drop.place : undefined);

    const end = () => {
      dragged.current = null;
      setDrop(null);
    };

    const source = (ref: PageTreeRef) => ({
      draggable: true,
      onDragStart: (event: DragEvent<HTMLElement>) => {
        event.stopPropagation();
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", "");
        dragged.current = ref;
      },
      onDragEnd: end
    });

    const zone = (target: PageTreeRef, placeAt: (event: DragEvent<HTMLElement>) => PageDropPlace, accepts: (item: PageTreeRef) => boolean) => ({
      onDragOver: (event: DragEvent<HTMLElement>) => {
        const item = dragged.current;

        if (!item || !accepts(item)) return;

        event.preventDefault();
        event.stopPropagation();
        const place = placeAt(event);
        if (placeFor(target) !== place) setDrop({ target, place });
      },
      onDrop: (event: DragEvent<HTMLElement>) => {
        const item = dragged.current;

        if (!item || !accepts(item)) return;

        event.preventDefault();
        event.stopPropagation();
        onMove(item, target, placeAt(event));
        end();
      }
    });

    const half = (event: DragEvent<HTMLElement>): PageDropPlace => (ratioIn(event) < 0.5 ? "before" : "after");

    const onArrows = (siblings: PageTreeRef[], index: number) => (event: KeyboardEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget) return;

      const step = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
      const target = siblings[index + step];

      if (!step || !target) return;

      event.preventDefault();
      onMove(siblings[index], target, step < 0 ? "before" : "after");
    };

    const pageRow = (page: CreatorPage, index: number, siblings: PageTreeRef[]) => {
      const ref: PageTreeRef = {
        kind: "page",
        id: page.id
      };
      const name = page.name || t("creator.untitled");
      const actions: Record<string, () => void> = {
        duplicate: () => onDuplicate(page),
        move: () => onMoveToFolder(page.id),
        delete: () => onDelete(page.id)
      };

      return (
        <li
          key={page.id}
          tabIndex={0}
          aria-label={name}
          {...source(ref)}
          {...zone(ref, half, (item) => item.kind === "page")}
          onContextMenu={(event) => {
            event.preventDefault();
            menuFor(page.id).current?.(event.clientX, event.clientY);
          }}
          onClick={(event) => {
            if (!(event.target instanceof Element) || !event.currentTarget.contains(event.target) || event.target.closest("button")) return;

            onOpen(page.id);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && event.target === event.currentTarget) onOpen(page.id);
            else onArrows(siblings, index)(event);
          }}
          className="relative flex cursor-grab items-center gap-2 py-1.5 pr-2 pl-2 outline-none select-none hover:bg-hover focus-visible:bg-hover"
        >
          <DropLine place={placeFor(ref)} />
          <RiDraggable className="size-4 shrink-0 text-muted" aria-hidden />
          <span className="flex min-w-0 flex-1 flex-col py-1">
            <span className="truncate text-label-lg font-medium">{name}</span>
            <span className="truncate text-label-md text-muted">
              {t("creator.pages.summary", {
                match: matchLabel(page),
                count: page.variables.length
              })}
            </span>
          </span>
          <MenuButton
            openAtRef={menuFor(page.id)}
            label={t("creator.pages.actions", { name })}
            items={[
              {
                value: "duplicate",
                label: t("creator.pages.duplicateAction")
              },
              ...(draft.folders.length > 0
                ? [
                    {
                      value: "move",
                      label: t("creator.pages.moveAction")
                    }
                  ]
                : []),
              {
                value: "delete",
                label: t("action.delete")
              }
            ]}
            onSelect={(value) => actions[value]?.()}
            className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-press hover:text-ink"
          >
            <RiMoreLine className="size-4" />
          </MenuButton>
        </li>
      );
    };

    const toggle = (id: string) =>
      setCollapsed((current) => {
        const next = new Set(current);
        if (!next.delete(id)) next.add(id);
        return next;
      });

    const rows = (pages: CreatorPage[]) => {
      const siblings = pages.map((page): PageTreeRef => ({
        kind: "page",
        id: page.id
      }));
      return pages.length > 0 && <ol className="divide-y divide-line">{pages.map((page, index) => pageRow(page, index, siblings))}</ol>;
    };

    return (
      <div className="flex flex-col gap-4">
        <div
          onDragOver={(event) => {
            if (dragged.current?.kind !== "page") return;

            event.preventDefault();
            if (drop) setDrop(null);
          }}
          onDrop={(event) => {
            if (dragged.current?.kind !== "page") return;

            event.preventDefault();
            onMoveToRoot(dragged.current.id);
            end();
          }}
        >
          <Frame
            title={t("creator.pages.sectionTitle")}
            padded={false}
            action={
              <Button size="sm" icon={<RiAddLine className="size-3.5" />} onClick={() => onAddPage()}>
                {t("creator.variables.addShort")}
              </Button>
            }
            footer={
              <>
                <span className="text-label-md text-muted">{t("creator.pages.groupHint")}</span>
                <Button
                  size="sm"
                  variant="link"
                  icon={<RiFolderAddLine className="size-3.5" />}
                  disabled={draft.folders.length >= FOLDERS_MAX}
                  onClick={onAddFolder}
                >
                  {t("creator.folders.add")}
                </Button>
              </>
            }
          >
            {rows(loose)}
          </Frame>
        </div>
        {segments.map(({ folder, pages }) => {
          if (!folder) return null;

          const ref: PageTreeRef = {
            kind: "folder",
            id: folder.id
          };
          const index = draft.folders.indexOf(folder);
          const closed = collapsed.has(folder.id);
          const place = placeFor(ref);
          const empty = pages.length === 0;

          return (
            <div
              key={folder.id}
              tabIndex={0}
              aria-label={folder.name}
              {...source(ref)}
              {...zone(
                ref,
                (event) => (dragged.current?.kind === "page" ? "into" : half(event)),
                () => true
              )}
              onKeyDown={onArrows(folderRefs, index)}
              className={cn(
                "relative cursor-grab rounded-lg outline-none transition-shadow focus-visible:ring-1 focus-visible:ring-primary",
                place === "into" && "ring-1 ring-primary"
              )}
            >
              <DropLine place={place} />
              <Frame
                title={folder.name}
                description={empty ? t("creator.folders.empty") : t("creator.folders.count", { count: pages.length })}
                padded={false}
                empty={empty}
                leading={
                  <button
                    type="button"
                    aria-expanded={!closed}
                    aria-label={t("creator.folders.toggle", { name: folder.name })}
                    onClick={() => toggle(folder.id)}
                    className="-ml-1.5 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-press hover:text-ink"
                  >
                    <RiArrowRightSLine className={cn("size-5 transition-transform duration-200", !closed && "rotate-90")} />
                  </button>
                }
                action={
                  <>
                    <Button
                      size="sm"
                      icon={<RiAddLine className="size-3.5" />}
                      aria-label={t("creator.pages.addToFolder", { name: folder.name })}
                      onClick={() => onAddPage(folder.id)}
                    >
                      {t("creator.variables.addShort")}
                    </Button>
                    {empty ? (
                      <Button size="sm" variant="secondary" icon={<RiEditLine className="size-3.5" />} onClick={() => onEditFolder(folder)}>
                        {t("creator.folders.rename")}
                      </Button>
                    ) : (
                      <MenuButton
                        label={t("creator.pages.actions", { name: folder.name })}
                        items={[
                          {
                            value: "rename",
                            label: t("creator.folders.rename")
                          }
                        ]}
                        onSelect={() => onEditFolder(folder)}
                        className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-press hover:text-ink"
                      >
                        <RiMoreLine className="size-4" />
                      </MenuButton>
                    )}
                  </>
                }
                footer={
                  <>
                    <span className="text-label-md text-muted">{t("creator.folders.unneeded")}</span>
                    <Button size="sm" variant="link" icon={<RiDeleteBinLine className="size-3.5" />} onClick={() => onDeleteFolder(folder.id)}>
                      {t("action.delete")}
                    </Button>
                  </>
                }
              >
                {!closed && rows(pages)}
              </Frame>
            </div>
          );
        })}
      </div>
    );
  };