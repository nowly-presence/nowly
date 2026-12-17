import { useI18n } from "@/hooks/i18n-provider";
import type { CreatorDraft, CreatorPage } from "@nowly/presence-creator/creator-types";
import { Button } from "@/ui/button";
import { Sheet } from "@/ui/sheet";
import { PageIdentityFields } from "@/features/creator/pages/page-identity-frame";

export const AddPageSheet = ({ draft, page, onChange, onCreate, onClose }: {
  draft: CreatorDraft;
  page: CreatorPage | null;
  onChange: (page: CreatorPage) => void;
  onCreate: (page: CreatorPage) => void;
  onClose: () => void;
}) => {
  const { t } = useI18n();

  return (
    <Sheet
      open={page !== null}
      onClose={onClose}
      title={t("creator.pages.add")}
      closeLabel={t("action.close")}
      footer={
        <>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            {t("action.cancel")}
          </Button>
          <Button className="flex-1" disabled={!page?.name.trim()} onClick={() => page && onCreate(page)}>
            {t("action.continue")}
          </Button>
        </>
      }
    >
      {page && (
        <div className="flex flex-col gap-4">
          <PageIdentityFields draft={draft} page={page} onChange={onChange} />
        </div>
      )}
    </Sheet>
  );
};