import { useI18n } from "@/hooks/i18n-provider";
import type { AiCall, AiCallStatus } from "@/features/ai-builder/session";
import { EmptyOverlay } from "@/features/ai-builder/empty-overlay";
import { cn } from "@/ui/cn";

const ROW_GRID = "grid grid-cols-[4.75rem_1rem_minmax(0,1fr)_minmax(0,1fr)_3.75rem] items-center gap-3 px-4";
const SKELETON_WIDTHS = ["w-24", "w-32", "w-20", "w-28", "w-24", "w-36"] as const;

const DOT_TONES: Record<AiCallStatus, string> = {
  running: "ai-pulse bg-primary",
  ok: "bg-success",
  error: "bg-danger"
};

export const StatusDot = ({ status }: { status: AiCallStatus }) => <span className={cn("size-2 rounded-full", DOT_TONES[status])} />;

const Head = () => {
  const { t } = useI18n();

  return (
    <div className={cn(ROW_GRID, "h-8 border-b border-line bg-hover/60 text-label-sm text-muted")}>
      <span>{t("ai.col.time")}</span>
      <span />
      <span>{t("ai.col.tool")}</span>
      <span>{t("ai.col.target")}</span>
      <span className="text-right">{t("ai.col.duration")}</span>
    </div>
  );
};

const CallRow = ({ call, selected, fresh, onSelect }: {
  call: AiCall;
  selected: boolean;
  fresh: boolean;
  onSelect: () => void;
}) => {
  const { t, locale } = useI18n();

  return (
    <li className={cn(fresh && "ai-line-in")}>
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className={cn(ROW_GRID, "h-9 w-full text-left font-mono text-label-sm transition-colors", selected ? "bg-primary-soft" : "hover:bg-hover")}
      >
        <span className="text-muted tabular-nums">{new Date(call.at).toLocaleTimeString(locale, { hour12: false })}</span>
        <StatusDot status={call.status} />
        <span className="truncate text-ink">{call.tool}</span>
        <span className="truncate text-muted">{call.target}</span>
        <span className="text-right text-muted tabular-nums">{call.status === "running" ? t("ai.status.running") : `${call.ms} ms`}</span>
      </button>
    </li>
  );
};

const SkeletonRow = ({ width }: { width: string }) => (
  <li aria-hidden className={cn(ROW_GRID, "h-9")}>
    <span className="h-2.5 w-12 rounded bg-hover" />
    <span className="size-2 rounded-full bg-hover" />
    <span className={cn("h-2.5 rounded bg-hover", width)} />
    <span className="h-2.5 w-2/3 rounded bg-hover/60" />
    <span className="ml-auto h-2.5 w-8 rounded bg-hover" />
  </li>
);

export const CallTable = ({ calls, selectedId, onSelect }: {
  calls: AiCall[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) => {
  const { t } = useI18n();

  return (
    <div className="flex flex-col">
      <Head />
      {calls.length === 0 ? (
        <div className="relative">
          <ul className="divide-y divide-line select-none">
            {SKELETON_WIDTHS.map((width) => (
              <SkeletonRow key={width} width={width} />
            ))}
          </ul>
          <EmptyOverlay>{t("ai.feed.empty")}</EmptyOverlay>
        </div>
      ) : (
        <ul className="scroll-thin max-h-[32rem] divide-y divide-line overflow-y-auto">
          {calls.map((call, index) => (
            <CallRow key={call.id} call={call} selected={call.id === selectedId} fresh={index === 0} onSelect={() => onSelect(call.id)} />
          ))}
        </ul>
      )}
    </div>
  );
};