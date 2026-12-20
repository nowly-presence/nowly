import { AiEntryRow } from "@/features/creator/ai-entry";
import { RiEditBoxLine, RiPaintFill, RiPencilLine, RiPuzzle2Line, RiUpload2Line } from "@remixicon/react";
import type { ReactNode } from "react";
import { EmptyHero } from "@/components/shared/empty-hero";
import { ScreenBody, ScreenTitle } from "@/components/shared/screen";
import { useI18n } from "@/hooks/i18n-provider";
import { IconTile } from "@/ui/icon-tile";
import { Row } from "@/ui/row";
import { cn } from "@/ui/cn";

const EditChip = ({ icon, className }: { icon: ReactNode; className: string }) => (
  <span className={cn("absolute flex size-8 items-center justify-center rounded-full border border-line bg-surface text-primary", className)}>{icon}</span>
);

const ActivityMock = () => (
  <div className="relative">
    <div className="flex w-64 items-center gap-3.5 rounded-lg border border-line bg-surface p-3.5">
      <span className="size-12 shrink-0 rounded-md bg-primary/30" />
      <span className="flex flex-1 flex-col gap-2">
        <span className="h-2 w-2/3 rounded-full bg-ink/70" />
        <span className="h-2 w-full rounded-full bg-line-strong" />
        <span className="h-2 w-1/2 rounded-full bg-line-strong" />
      </span>
    </div>
    <EditChip icon={<RiPaintFill className="size-4" />} className="-top-4 -right-4" />
    <EditChip icon={<RiPencilLine className="size-4" />} className="-bottom-4 -left-4" />
  </div>
);

export const CreatorWelcome = ({ onCreate, onNewActivity, onImport }: {
  onCreate: () => void;
  onNewActivity: () => void;
  onImport: () => void;
}) => {
  const { t } = useI18n();

  return (
    <ScreenBody className="gap-5">
      <ScreenTitle title={t("creator.home.title")} subtitle={t("creator.home.subtitle")} />
      <section className="flex flex-col gap-1 rounded-lg border border-line bg-hover p-1">
        <EmptyHero visual={<ActivityMock />} />
        <div className="divide-y divide-line overflow-hidden rounded-md border border-line bg-surface">
          <Row
            leading={<IconTile icon={<RiPuzzle2Line className="size-[18px] text-muted" />} />}
            title={t("createChoice.presence")}
            description={t("createChoice.presenceHint")}
            onClick={onCreate}
            chevron
          />
          <Row
            leading={<IconTile icon={<RiEditBoxLine className="size-[18px] text-muted" />} />}
            title={t("createChoice.custom")}
            description={t("createChoice.customHint")}
            onClick={onNewActivity}
            chevron
          />
          <AiEntryRow />
          <Row
            leading={<IconTile icon={<RiUpload2Line className="size-[18px] text-muted" />} />}
            title={t("creator.home.import")}
            description={t("creator.home.importHint")}
            onClick={onImport}
            chevron
          />
        </div>
      </section>
    </ScreenBody>
  );
};