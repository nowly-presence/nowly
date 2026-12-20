import { useI18n } from "@/hooks/i18n-provider";
import { EmptyOverlay } from "@/features/ai-builder/empty-overlay";
import { StatusDot } from "@/features/ai-builder/developer-feed";
import type { AiCall } from "@/features/ai-builder/session";
import { Badge } from "@/ui/badge";
import { Frame } from "@/ui/frame";

const STATUS_TONES = {
  running: "primary",
  ok: "success",
  error: "danger"
} as const;
const SKELETON_ROWS = ["w-20", "w-28", "w-16", "w-24"] as const;

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-3 text-label-md">
    <dt className="text-muted">{label}</dt>
    <dd className="min-w-0 truncate text-right font-mono text-ink">{children}</dd>
  </div>
);

export const CallDetail = ({ call }: {
  call?: AiCall;
}) => {
  const { t, locale } = useI18n();

  return (
    <Frame title={t("ai.detail.title")}>
      {call ? (
        <div className="flex flex-col gap-3">
          <dl className="flex flex-col gap-2">
            <Field label={t("ai.col.tool")}>{call.tool}</Field>
            <Field label={t("ai.col.target")}>{call.target}</Field>
            <Field label={t("ai.col.time")}>{new Date(call.at).toLocaleTimeString(locale, { hour12: false })}</Field>
            <Field label={t("ai.col.duration")}>{call.status === "running" ? t("ai.status.running") : `${call.ms} ms`}</Field>
          </dl>
          <Badge tone={STATUS_TONES[call.status]} icon={<StatusDot status={call.status} />} className="self-start">
            {t(`ai.status.${call.status}`)}
          </Badge>
          {call.summary && <p className="rounded-md bg-hover px-3 py-2 font-mono text-label-sm break-words text-muted">{call.summary}</p>}
        </div>
      ) : (
        <div className="relative">
          <div aria-hidden className="flex flex-col gap-3 select-none">
            {SKELETON_ROWS.map((width) => (
              <div key={width} className="flex items-center justify-between">
                <span className="h-2.5 w-12 rounded bg-hover" />
                <span className={`h-2.5 rounded bg-hover ${width}`} />
              </div>
            ))}
            <span className="h-12 rounded-md bg-hover" />
          </div>
          <EmptyOverlay>{t("ai.detail.empty")}</EmptyOverlay>
        </div>
      )}
    </Frame>
  );
};