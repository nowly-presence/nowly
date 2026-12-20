import { RiCheckLine, RiCloseLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import type { AiCall, AiCallStatus } from "@/features/ai-builder/session";
import { cn } from "@/ui/cn";
import { DotSeparator } from "@/ui/dot-separator";

const FEED_LENGTH = 12;

const StatusMark = ({ status }: {
  status: AiCallStatus;
}) => {
  if (status === "running") {
    return (
      <span className="relative flex size-6 shrink-0 items-center justify-center">
        <span className="ai-ring absolute inset-0 rounded-full border border-primary" />
        <span className="size-2 rounded-full bg-primary" />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-full",
        status === "ok" ? "bg-success-soft text-success" : "bg-danger-soft text-danger"
      )}
    >
      {status === "ok" ? <RiCheckLine className="size-3.5" /> : <RiCloseLine className="size-3.5" />}
    </span>
  );
};

const CallRow = ({ call, fresh }: {
  call: AiCall;
  fresh: boolean;
}) => {
  const { t, locale } = useI18n();

  return (
    <li className={cn("flex items-center gap-3 px-4 py-2.5", fresh && "ai-line-in")}>
      <StatusMark status={call.status} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-mono text-label-md text-ink">{call.tool}</span>
        <span className="flex min-w-0 items-center gap-1.5 text-label-sm text-muted">
          <span className="shrink-0">{call.target}</span>
          <DotSeparator />
          <span className="truncate">{call.summary}</span>
        </span>
      </div>
      <div className="flex shrink-0 flex-col items-end">
        <span className="font-mono text-label-sm text-muted tabular-nums">{call.status === "running" ? t("ai.status.running") : `${call.ms} ms`}</span>
        <span className="font-mono text-label-sm text-muted/70 tabular-nums">{new Date(call.at).toLocaleTimeString(locale)}</span>
      </div>
    </li>
  );
};

const SKELETON_ROWS = ["w-32", "w-24", "w-40", "w-28"] as const;

const SkeletonRow = ({ width }: { width: string }) => (
  <li aria-hidden className="flex items-center gap-3 px-4 py-2.5">
    <span className="size-6 shrink-0 rounded-full bg-hover" />
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span className={cn("h-3 rounded bg-hover", width)} />
      <span className="h-2.5 w-3/4 rounded bg-hover/60" />
    </div>
    <span className="h-3 w-10 rounded bg-hover" />
  </li>
);

export const CallFeed = ({ calls }: {
  calls: AiCall[];
}) => {
  const { t } = useI18n();

  if (calls.length === 0) {
    return (
      <div className="relative">
        <ul className="divide-y divide-line opacity-60 blur-[1px] select-none">
          {SKELETON_ROWS.map((width) => (
            <SkeletonRow key={width} width={width} />
          ))}
        </ul>
        <p className="absolute inset-0 flex items-center justify-center">
          <span className="rounded-md bg-surface/80 px-3 py-1.5 text-body-sm text-muted">{t("ai.feed.empty")}</span>
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-line">
      {calls.slice(0, FEED_LENGTH).map((call, index) => (
        <CallRow key={call.id} call={call} fresh={index === 0} />
      ))}
    </ul>
  );
};