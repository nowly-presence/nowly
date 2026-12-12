import { RiGiftLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav } from "@/hooks/navigation-provider";
import { useRecap } from "@/hooks/use-recap";
import { Group } from "@/ui/card";
import { Row } from "@/ui/row";

export const RecapRow = () => {
  const { t } = useI18n();
  const { push } = useNav();
  const recap = useRecap();

  if (!recap || recap.year === null || (!recap.summary && recap.enabled)) return null;

  return (
    <Group>
      <Row
        leading={<RiGiftLine className="size-[18px] text-muted" />}
        title={t("recap.title", { year: recap.year })}
        description={t("recap.entry")}
        onClick={() => push({ name: "recap" })}
        chevron
      />
    </Group>
  );
};