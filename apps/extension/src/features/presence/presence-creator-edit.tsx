import { RiMagicLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav } from "@/hooks/navigation-provider";
import { useCreatorPresenceProbe } from "@/hooks/use-creator-presence-probe";
import { Row } from "@/ui/row";

export const PresenceCreatorEdit = ({ slug }: {
  slug: string;
}) => {
  const { t } = useI18n();
  const { push } = useNav();
  const editable = useCreatorPresenceProbe(slug, true);

  if (!editable) return null;

  return (
    <Row
      title={t("creator.published.edit")}
      leading={<RiMagicLine className="size-4.5" />}
      chevron
      onClick={() =>
        push({
          name: "creator",
          presenceSlug: slug
        })
      }
    />
  );
};