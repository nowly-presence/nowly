import { useRef, useState, type ChangeEvent } from "react";
import type { CreateTabActivities } from "@/components/shared/create-tab-slot";
import { Section } from "@/ui/section";
import { RiAddLine, RiBookOpenLine, RiEditBoxLine, RiPuzzle2Line, RiDeleteBinLine, RiDownload2Line, RiSparklingLine, RiUpload2Line } from "@remixicon/react";
import { ScreenBody, ScreenTitle } from "@/components/shared/screen";
import { Group } from "@/ui/card";
import { aiPanel } from "@/hooks/ai-panel";
import { useNav } from "@/hooks/navigation-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { formatDate } from "@/lib/format";
import type { CreatorDraft } from "@nowly/presence-creator/creator-types";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { ButtonGroup } from "@/ui/button-group";
import { ChoiceCard } from "@/ui/choice-card";
import { IconTile } from "@/ui/icon-tile";
import { Row } from "@/ui/row";
import { Sheet } from "@/ui/sheet";
import { Skeleton } from "@/ui/skeleton";
import { SUBMISSION_TONES, statusKey } from "@/lib/submission-status";
import { presenceSlug } from "@nowly/presence-creator/creator-draft";
import { DraftLogo } from "@/features/creator/review/draft-preview";
import { AiEntryRow } from "@/features/creator/ai-entry";
import { BetaTitle } from "@/components/shared/beta-title";
import { CreatorWelcome } from "@/features/creator/welcome";
import { CreatorPublishedRow } from "@/features/creator/published-row";
import type { PublishedCreation } from "@/hooks/use-published-creations";

type CreatorHomeProps = {
  drafts: CreatorDraft[];
  published: PublishedCreation[];
  onOpenPublished: (slug: string) => void;
  ready: boolean;
  onCreate: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onImport: (file: File) => void;
  onExport: (draft: CreatorDraft) => void;
  activities: CreateTabActivities;
};

const LOGO_SIZE = 40;

type DraftGroup = "open" | "review" | "published" | "rejected";

const GROUP_ORDER: DraftGroup[] = ["open", "review", "published", "rejected"];

const groupOf = (draft: CreatorDraft): DraftGroup => {
  const status = draft.submission?.status;

  if (status === "published") return "published";
  if (status === "rejected") return "rejected";
  if (status === "submitted" || status === "approved" || status === "in_progress") return "review";

  return "open";
};

const DraftRow = ({ draft, onOpen, onExport, onDelete }: {
  draft: CreatorDraft;
  onOpen: () => void;
  onExport: () => void;
  onDelete: () => void;
}) => {
  const { t, locale } = useI18n();
  const { push } = useNav();
  const name = draft.name.trim() || t("creator.untitled");

  return (
    <Row
      leading={<DraftLogo draft={draft} size={LOGO_SIZE} rounded="rounded-md" />}
      title={
        <span className="flex items-center gap-2">
          <span className="truncate">{name}</span>
          <Badge tone={draft.submission ? SUBMISSION_TONES[draft.submission.status] : "neutral"}>{t(statusKey(draft))}</Badge>
        </span>
      }
      description={t("creator.home.edited", { date: formatDate(new Date(draft.updatedAt).toISOString(), locale) ?? "" })}
      onClick={onOpen}
      trailing={
        <ButtonGroup label={name}>
          {draft.submission?.status === "published" && (
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={t("creator.home.openLibrary")}
              title={t("creator.home.openLibrary")}
              onClick={(event) => {
                event.stopPropagation();
                push({
                  name: "presence",
                  slug: presenceSlug(draft.name)
                });
              }}
            >
              <RiBookOpenLine className="size-4" />
            </Button>
          )}
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={t("creator.home.export")}
            title={t("creator.home.export")}
            onClick={(event) => {
              event.stopPropagation();
              onExport();
            }}
          >
            <RiDownload2Line className="size-4" />
          </Button>
          {(!draft.submission || draft.submission.status === "rejected") && (
            <Button
              size="icon-sm"
              variant="ghost"
              className="hover:text-danger"
              aria-label={t("creator.home.delete")}
              title={t("creator.home.delete")}
              onClick={(event) => {
                event.stopPropagation();
                onDelete();
              }}
            >
              <RiDeleteBinLine className="size-4" />
            </Button>
          )}
        </ButtonGroup>
      }
    />
  );
};

export const CreatorHome = ({ drafts, published, onOpenPublished, ready, onCreate, onOpen, onDelete, onImport, onExport, activities }: CreatorHomeProps) => {
  const { t } = useI18n();
  const [choosing, setChoosing] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<CreatorDraft | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const pickFile = (event: ChangeEvent<HTMLInputElement>) => {
    const [file] = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (file) onImport(file);
  };

  if (ready && activities.ready && drafts.length + published.length + activities.count === 0) {
    return (
      <>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={pickFile} />
        <CreatorWelcome onCreate={onCreate} onNewActivity={activities.onNew} onImport={() => fileRef.current?.click()} />
        {activities.overlays}
      </>
    );
  }

  const rows = GROUP_ORDER.flatMap((group) => [
    ...drafts
      .filter((draft) => groupOf(draft) === group)
      .map((draft) => (
        <DraftRow key={draft.id} draft={draft} onOpen={() => onOpen(draft.id)} onExport={() => onExport(draft)} onDelete={() => setPendingDelete(draft)} />
      )),
    ...(group === "published"
      ? published.map((creation) => <CreatorPublishedRow key={creation.slug} creation={creation} onOpen={() => onOpenPublished(creation.slug)} />)
      : [])
  ]);

  const presenceCount = drafts.length + published.length;

  return (
    <ScreenBody className="gap-5">
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={pickFile} />

      {!ready || !activities.ready ? (
        <Skeleton className="h-48" />
      ) : (
        <>
          <ScreenTitle
            title={t("creator.home.title")}
            subtitle={t("creator.home.subtitle")}
            action={
              <Button size="sm" icon={<RiAddLine className="size-[18px]" />} onClick={() => setChoosing(true)}>
                {t("creator.home.new")}
              </Button>
            }
          />
          {activities.count > 0 && (
            <Section title={t("custom.list.title", { count: activities.count })}>
              <Group>{activities.rows}</Group>
              <p className="px-1 text-label-sm text-muted">{t("custom.list.replacesTabs")}</p>
            </Section>
          )}
          {presenceCount > 0 && (
            <Section title={t("creator.home.presencesTitle", { count: presenceCount })}>
              <Group>{rows}</Group>
            </Section>
          )}
          <Section title={t("creator.home.actions")}>
            <Group>
              <AiEntryRow />
              <Row
                leading={<IconTile icon={<RiUpload2Line className="size-[18px] text-muted" />} />}
                title={t("creator.home.import")}
                description={t("creator.home.importHint")}
                onClick={() => fileRef.current?.click()}
                chevron
              />
            </Group>
          </Section>
        </>
      )}

      <Sheet open={choosing} onClose={() => setChoosing(false)} title={t("creator.home.newTitle")} closeLabel={t("action.close")}>
        <div className="flex flex-col gap-2">
          <ChoiceCard
            onSelect={() => {
              setChoosing(false);
              onCreate();
            }}
            icon={<RiPuzzle2Line className="size-[18px]" />}
            title={t("createChoice.presence")}
            description={t("createChoice.presenceHint")}
          />
          {activities.canCreate && (
            <ChoiceCard
              onSelect={() => {
                setChoosing(false);
                activities.onNew();
              }}
              icon={<RiEditBoxLine className="size-[18px]" />}
              title={t("createChoice.custom")}
              description={t("createChoice.customHint")}
            />
          )}
          <ChoiceCard
            onSelect={() => {
              setChoosing(false);
              aiPanel.open();
            }}
            icon={<RiSparklingLine className="size-[18px]" />}
            title={<BetaTitle>{t("ai.entry.title")}</BetaTitle>}
            description={t("ai.entry.hint")}
          />
        </div>
      </Sheet>

      <Sheet
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        title={t("creator.home.deleteTitle", { name: pendingDelete?.name.trim() || t("creator.untitled") })}
        description={t(pendingDelete?.submission ? "creator.home.deleteRejectedDescription" : "creator.home.deleteDescription")}
        closeLabel={t("action.close")}
        footer={
          <>
            <Button variant="secondary" className="flex-1" onClick={() => setPendingDelete(null)}>
              {t("action.cancel")}
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              onClick={() => {
                if (pendingDelete) onDelete(pendingDelete.id);
                setPendingDelete(null);
              }}
            >
              {t(pendingDelete?.submission ? "creator.home.deleteForever" : "creator.home.delete")}
            </Button>
          </>
        }
      />
      {activities.overlays}
    </ScreenBody>
  );
};