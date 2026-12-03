"use client";

import type { ReportStatus } from "@/features/staff/reports/api";
import { Badge } from "@nowly/ui";
import { useTranslations } from "next-intl";

const VARIANTS = {
  new: "default",
  in_progress: "secondary",
  info_requested: "outline",
  fixed: "secondary",
  closed: "outline"
} as const;

export const ReportStatusBadge = ({ status }: {
  status: ReportStatus;
}) => {
  const t = useTranslations("staff");

  return (
    <Badge variant={VARIANTS[status]}>
      {t(`reports-status-${status}`)}
    </Badge>
  );
};