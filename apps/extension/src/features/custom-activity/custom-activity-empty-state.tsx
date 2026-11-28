import { RiAddLine, RiLayoutGridLine, RiSparkling2Line } from "@remixicon/react";
import { IntroCard } from "@/components/shared/intro-card";
import { useI18n } from "@/hooks/i18n-provider";
import { Button } from "@/ui/button";

export const CustomActivityEmptyState = ({ onCreate, onTemplates }: {
  onCreate: () => void;
  onTemplates: () => void;
}) => {
  const { t } = useI18n();

  return (
    <IntroCard icon={<RiSparkling2Line className="size-5" />} title={t("custom.empty.title")} description={t("custom.empty.description")}>
      <div className="flex flex-col gap-2">
        <Button icon={<RiAddLine className="size-4" />} onClick={onCreate}>
          {t("custom.empty.action")}
        </Button>
        <Button variant="secondary" icon={<RiLayoutGridLine className="size-4" />} onClick={onTemplates}>
          {t("custom.empty.templates")}
        </Button>
      </div>
    </IntroCard>
  );
};