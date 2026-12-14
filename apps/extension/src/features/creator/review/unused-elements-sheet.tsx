import { useI18n } from "@/hooks/i18n-provider";
import { readableName } from "@/lib/readable-name";
import type { CreatorPage, CreatorVariable } from "@nowly/presence-creator/creator-types";
import { Button } from "@/ui/button";
import { Group } from "@/ui/card";
import { Row } from "@/ui/row";
import { Sheet } from "@/ui/sheet";

export const UnusedElementsSheet = ({ open, unused, onClose, onConfirm }: {
  open: boolean;
  unused: {
    page: CreatorPage;
    variables: CreatorVariable[];
  }[];
  onClose: () => void;
  onConfirm: () => void;
}) => {
  const { t } = useI18n();

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t("creator.submit.unusedTitle")}
      description={t("creator.submit.unusedDescription")}
      closeLabel={t("action.close")}
      footer={
        <>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            {t("creator.submit.unusedCancel")}
          </Button>
          <Button className="flex-1" onClick={onConfirm}>
            {t("creator.submit.unusedConfirm")}
          </Button>
        </>
      }
    >
      <Group>
        {unused.map(({ page, variables }) => (
          <Row key={page.id} title={page.name} description={variables.map((variable) => readableName(variable.name)).join(", ")} align="start" />
        ))}
      </Group>
    </Sheet>
  );
};