import type { ReactNode } from "react";
import { Badge } from "@/ui/badge";
import { useI18n } from "@/hooks/i18n-provider";

export const BetaTitle = ({ children }: {
  children: ReactNode;
}) => {
  const { t } = useI18n();

  return (
    <span className="flex items-center gap-2">
      <span className="truncate">{children}</span>
      <Badge tone="primary">{t("ai.entry.beta")}</Badge>
    </span>
  );
};