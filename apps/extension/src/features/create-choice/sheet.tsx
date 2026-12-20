import { RiEditBoxLine, RiPuzzle2Line } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav } from "@/hooks/navigation-provider";
import { ChoiceCard } from "@/ui/choice-card";
import { Sheet } from "@/ui/sheet";

export const CreateChoiceSheet = () => {
  const { t } = useI18n();
  const { createSeed: seed, closeCreateChoice, setTab, push } = useNav();

  if (!seed) return null;

  return (
    <Sheet open onClose={closeCreateChoice} closeLabel={t("action.close")} title={t("createChoice.title", { host: seed.host })}>
      <div className="flex flex-col gap-2">
        <ChoiceCard
          onSelect={() => {
            closeCreateChoice();
            setTab("creator");
            push({
              name: "custom-activity",
              id: null,
              seed
            });
          }}
          icon={<RiEditBoxLine className="size-[18px]" />}
          title={t("createChoice.custom")}
          description={t("createChoice.customHint")}
        />
        <ChoiceCard
          onSelect={() => {
            closeCreateChoice();
            setTab("creator");
            push({
              name: "creator",
              seed
            });
          }}
          icon={<RiPuzzle2Line className="size-[18px]" />}
          title={t("createChoice.presence")}
          description={t("createChoice.presenceHint")}
        />
      </div>
    </Sheet>
  );
};