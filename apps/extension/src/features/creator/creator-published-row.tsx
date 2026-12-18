import { useI18n } from "@/hooks/i18n-provider";
import type { PublishedCreation } from "@/hooks/use-published-creations";
import { assetUrl } from "@/shared/presence-assets";
import { SUBMISSION_TONES } from "@/lib/submission-status";
import { Badge } from "@/ui/badge";
import { Row } from "@/ui/row";

const LOGO_SIZE = 40;

export const CreatorPublishedRow = ({ creation, onOpen }: {
  creation: PublishedCreation;
  onOpen: () => void;
}) => {
  const { t } = useI18n();

  return (
    <Row
      leading={
        <img
          src={assetUrl(creation.slug, "logo")}
          alt=""
          style={{
            width: LOGO_SIZE,
            height: LOGO_SIZE
          }}
          className="shrink-0 rounded-md bg-hover object-cover"
        />
      }
      title={creation.name}
      description={<Badge tone={SUBMISSION_TONES.published}>{t("creator.status.published")}</Badge>}
      chevron
      onClick={onOpen}
    />
  );
};