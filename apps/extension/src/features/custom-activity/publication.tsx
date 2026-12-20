import { useEffect, useState } from "react";
import { RiShareForwardLine } from "@remixicon/react";
import { FeatureReveal } from "@/components/shared/feature-reveal";
import { useI18n } from "@/hooks/i18n-provider";
import { IconTile } from "@/ui/icon-tile";
import { Row } from "@/ui/row";
import { sendMessage } from "@/lib/messages";
import { CustomActivityPublicationDialog } from "./publication-dialog";

export const CustomActivityPublication = ({ id }: {
  id: string;
}) => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [published, setPublished] = useState(false);
  useEffect(() => {
    if (open) return;

    let cancelled = false;
    const load = () =>
      void sendMessage("GET_OWN_ACTIVITY_PUBLICATION", { id })
        .then((result) => {
          if (!cancelled && result.ok) setPublished(Boolean(result.url && result.published));
        })
        .catch(() => {});
    load();
    window.addEventListener("focus", load);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", load);
    };
  }, [id, open]);
  return (
    <div>
      <FeatureReveal id="custom-public-sharing" version="2.5.0" text={t("custom.public.description")}>
        <Row
          leading={<IconTile icon={<RiShareForwardLine className="size-[18px] text-muted" />} />}
          title={t(published ? "custom.public.updateTitle" : "custom.public.share")}
          description={t(published ? "custom.public.updateHint" : "custom.public.invitation")}
          onClick={() => setOpen(true)}
          chevron
        />
      </FeatureReveal>
      {open && <CustomActivityPublicationDialog id={id} onClose={() => setOpen(false)} />}
    </div>
  );
};