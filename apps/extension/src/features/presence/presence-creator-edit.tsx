import { RiMagicLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav } from "@/hooks/navigation-provider";
import { useCreatorAccount } from "@/hooks/use-creator-account";
import { useCreatorPresenceProbe } from "@/hooks/use-creator-presence-probe";
import { Button } from "@/ui/button";
import { Group } from "@/ui/card";
import { Row } from "@/ui/row";

export const PresenceCreatorEdit = ({ slug }: {
  slug: string;
}) => {
  const { t } = useI18n();
  const { push } = useNav();
  const { account } = useCreatorAccount();
  const editable = useCreatorPresenceProbe(slug, Boolean(account?.creator));

  if (!editable) return null;

  return (
    <Group>
      <Row
        title={t("creator.published.edit")}
        description={t("creator.published.editHint")}
        align="start"
        trailing={
          <Button
            size="sm"
            variant="secondary"
            icon={<RiMagicLine className="size-4" />}
            onClick={() =>
              push({
                name: "creator",
                presenceSlug: slug
              })
            }
          >
            {t("action.edit")}
          </Button>
        }
      />
    </Group>
  );
};