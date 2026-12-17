import { useCallback, useEffect, useRef, useState } from "react";
import { RiCheckboxBlankCircleLine, RiCheckboxCircleFill, RiCloseCircleFill, RiCursorLine, RiFlaskLine, RiHand, RiMagicLine, RiStopLine } from "@remixicon/react";
import { useI18n, type MessageKey } from "@/hooks/i18n-provider";
import { sendMessage } from "@/lib/messages";
import { findPage } from "@nowly/presence-creator/creator-activity";
import type { CreatorDraft, CreatorTestRecord } from "@nowly/presence-creator/creator-types";
import { pagePasses, pageTestStatus, testableUrl, type PageTestStatus } from "@/features/creator/review/page-test";
import type { DraftUpdate } from "@/features/creator/use-draft-editor";
import { Button, Spinner } from "@/ui/button";
import { Group } from "@/ui/card";
import { ChoiceCard } from "@/ui/choice-card";
import { Row } from "@/ui/row";
import { Sheet } from "@/ui/sheet";
import { TicketPart } from "@/features/creator/review/ticket-part";

const MANUAL_TICK_MS = 2000;

const STATUS: Record<
  PageTestStatus,
  {
    label: MessageKey;
    className: string;
    icon: typeof RiHand;
  }
> = {
  passed: {
    label: "creator.test.passed",
    className: "text-success",
    icon: RiCheckboxCircleFill
  },
  failed: {
    label: "creator.test.failed",
    className: "text-danger",
    icon: RiCloseCircleFill
  },
  manual: {
    label: "creator.test.manualNeeded",
    className: "text-muted",
    icon: RiCursorLine
  },
  untested: {
    label: "creator.test.untested",
    className: "text-muted",
    icon: RiCheckboxBlankCircleLine
  }
};

type Mode = {
  kind: "idle";
} | {
  kind: "manual";
} | {
  kind: "auto";
  pageId?: string;
};

export const TestRow = ({ draft, update, blocked }: {
  draft: CreatorDraft;
  update: DraftUpdate;
  blocked: boolean;
}) => {
  const { t } = useI18n();
  const [choosing, setChoosing] = useState(false);
  const [details, setDetails] = useState(false);
  const [mode, setMode] = useState<Mode>({ kind: "idle" });
  const run = useRef(0);
  const latest = useRef(draft);
  latest.current = draft;

  useEffect(() => () => void run.current++, []);

  const record = useCallback((change: (test: CreatorTestRecord) => CreatorTestRecord) =>
    update((current) => ({
      ...current,
      test: change(
        current.test ?? {
          runs: 0,
          pages: {}
        }
      )
    })), [update]);
  const addRun = () =>
    record((test) => ({
      ...test,
      runs: test.runs + 1
    }));

  useEffect(() => {
    if (mode.kind !== "manual") return;

    const tick = async () => {
      const current = latest.current;
      const response = await sendMessage("CREATOR_EXTRACT", { variables: current.pages.flatMap((page) => page.variables) });

      if (!response.ok) return;

      const page = findPage(current.pages, response.extraction.url);

      if (!page || current.test?.pages[page.id] === "passed" || !pagePasses(current, page, response.extraction)) return;

      record((test) => ({
        ...test,
        pages: {
          ...test.pages,
          [page.id]: "passed"
        }
      }));
    };

    const id = window.setInterval(() => void tick(), MANUAL_TICK_MS);
    return () => window.clearInterval(id);
  }, [mode.kind, record]);

  const startManual = () => {
    setChoosing(false);
    addRun();
    setMode({ kind: "manual" });
  };

  const startAuto = async () => {
    setChoosing(false);
    addRun();
    const id = ++run.current;

    for (const page of draft.pages) {
      const url = testableUrl(draft, page);

      if (!url) continue;

      setMode({
        kind: "auto",
        pageId: page.id
      });
      const response = await sendMessage("CREATOR_PROBE_PAGE", {
        url,
        variables: page.variables
      });

      if (run.current !== id) return;

      const status = response.ok && pagePasses(draft, page, response.extraction) ? "passed" : "failed";
      record((test) => ({
        ...test,
        pages: {
          ...test.pages,
          [page.id]: status
        }
      }));
    }

    setMode({ kind: "idle" });
  };

  const stop = () => {
    run.current++;
    setMode({ kind: "idle" });
  };

  const runs = draft.test?.runs ?? 0;
  const passed = draft.pages.filter((page) => pageTestStatus(draft, page) === "passed").length;
  const openChoice = () => {
    setDetails(false);
    setChoosing(true);
  };

  return (
    <TicketPart>
      <Row
        leading={
          <span className="flex size-8 items-center justify-center rounded-md bg-hover text-muted [&>svg]:size-4">
            {mode.kind === "auto" ? <Spinner /> : <RiFlaskLine />}
          </span>
        }
        title={t("creator.test.title")}
        description={
          mode.kind === "manual" ? (
            t("creator.test.manualRunning")
          ) : mode.kind === "auto" ? (
            t("creator.test.autoRunning")
          ) : runs > 0 ? (
            <span className={passed === draft.pages.length ? "text-success" : undefined}>
              {t("creator.test.result", {
                passed,
                total: draft.pages.length
              })}
            </span>
          ) : (
            t("creator.test.never")
          )
        }
        trailing={
          mode.kind !== "idle" ? (
            <Button size="sm" variant="secondary" icon={<RiStopLine className="size-4" />} onClick={stop}>
              {t("creator.test.stop")}
            </Button>
          ) : runs > 0 ? (
            <span className="text-label-md font-medium text-primary">{t("creator.test.details")}</span>
          ) : (
            <Button size="sm" disabled={blocked || draft.pages.length === 0} onClick={openChoice}>
              {t("creator.test.start")}
            </Button>
          )
        }
        onClick={mode.kind === "idle" && runs > 0 ? () => setDetails(true) : undefined}
      />
      <Sheet
        open={details}
        onClose={() => setDetails(false)}
        title={t("creator.test.title")}
        description={t("creator.test.runs", { count: runs })}
        closeLabel={t("action.close")}
      >
        <div className="flex flex-col gap-3">
          <Group>
            {draft.pages.map((page) => {
              const { label, className, icon: Icon } = STATUS[pageTestStatus(draft, page)];
              return (
                <Row
                  key={page.id}
                  title={page.name}
                  description={<span className={className}>{t(label)}</span>}
                  trailing={<Icon className={`size-4 ${className}`} />}
                />
              );
            })}
          </Group>
          <Button variant="secondary" icon={<RiFlaskLine className="size-4" />} disabled={blocked || draft.pages.length === 0} onClick={openChoice}>
            {t("creator.test.again")}
          </Button>
        </div>
      </Sheet>
      <Sheet
        open={choosing}
        onClose={() => setChoosing(false)}
        title={t("creator.test.choiceTitle")}
        description={t("creator.test.choiceDescription")}
        closeLabel={t("action.close")}
      >
        <div className="flex flex-col gap-2">
          <ChoiceCard
            onSelect={() => void startAuto()}
            icon={<RiMagicLine className="size-4" />}
            title={t("creator.test.auto")}
            description={t("creator.test.autoHint")}
          />
          <ChoiceCard onSelect={startManual} icon={<RiHand className="size-4" />} title={t("creator.test.manual")} description={t("creator.test.manualHint")} />
        </div>
      </Sheet>
    </TicketPart>
  );
};