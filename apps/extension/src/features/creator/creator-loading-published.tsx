import { BackHeader, ScreenBody } from "@/components/shared/screen";
import { useI18n, type MessageKey } from "@/hooks/i18n-provider";
import { Button } from "@/ui/button";
import { Skeleton } from "@/ui/skeleton";
import type { PublishedPresenceLoader } from "@/features/creator/use-published-presence-loader";
import type { PublishedPresenceError } from "@nowly/presence-creator/creator-submission";

const ERROR_KEYS: Record<PublishedPresenceError, MessageKey> = {
  UNAUTHORIZED: "creator.submit.errorUnauthorized",
  NOT_FOUND: "admin.error.notFound",
  CODE_CHANGED: "creator.submit.errorCodeChanged",
  UNAVAILABLE: "admin.error.unavailable",
  NETWORK: "creator.submit.errorNetwork"
};

export const CreatorLoadingPublished = ({ loader, onBack }: {
  loader: PublishedPresenceLoader;
  onBack: () => void;
}) => {
  const { t } = useI18n();
  return (
    <div className="flex min-h-full flex-col">
      <BackHeader title={t("creator.title")} onBack={onBack} backLabel={t("action.back")} />
      <ScreenBody className="pt-0">
        {loader.error ? (
          <div className="flex flex-col gap-3">
            <p className="text-body-sm text-danger">{t("creator.published.error")}</p>
            <p className="text-label-md text-muted">{t(ERROR_KEYS[loader.error])}</p>
            <Button variant="secondary" onClick={loader.retry}>
              {t("creator.published.retry")}
            </Button>
          </div>
        ) : (
          <div aria-busy="true" className="flex flex-col gap-3">
            <p className="text-body-sm text-muted">{t("creator.published.loading")}</p>
            <Skeleton className="h-24" />
          </div>
        )}
      </ScreenBody>
    </div>
  );
};