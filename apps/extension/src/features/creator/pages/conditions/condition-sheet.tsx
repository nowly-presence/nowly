import { useEffect, useState, type ReactNode } from "react";
import { RiArrowLeftLine, RiFilter3Line, RiFlashlightLine, RiGitBranchLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { CONDITION_ACTIONS_MAX, CONDITION_CHECKS_MAX, createConditionAction, createConditionCheck } from "@nowly/presence-creator/creator-conditions";
import { writtenLocales } from "@nowly/presence-creator/creator-files";
import type { CreatorCondition, CreatorConditionAction, CreatorConditionActionKind, CreatorConditionCheck, CreatorConditionJoin, CreatorDraft, CreatorPage } from "@nowly/presence-creator/creator-types";
import { Button } from "@/ui/button";
import { Select } from "@/ui/select";
import { Sheet } from "@/ui/sheet";
import { ConfirmDeleteSheet } from "@/features/creator/pages/confirm-delete-sheet";
import { CreatorLocaleTabs, useEditLocale } from "@/features/creator/creator-locale-tabs";
import { ConditionActionCard } from "@/features/creator/pages/conditions/condition-action-card";
import { Keyword } from "@/components/shared/condition-rule-block";
import { ConditionAddTile } from "@/features/creator/pages/conditions/condition-add-tile";
import { initialOpenAction, initialOpenCheck, openActionAfterRemove, openCheckAfterRemove, toggleOpenAction, toggleOpenCheck } from "@/features/creator/pages/conditions/condition-collapse";
import { Rail, RailStep } from "@/features/creator/pages/conditions/condition-rail";
import { ConditionPicker } from "@/features/creator/pages/conditions/condition-picker";
import { ConditionTest } from "@/features/creator/pages/conditions/condition-test";

type Branch = "actions" | "elseActions";

const JOINS: CreatorConditionJoin[] = ["and", "or"];

type ConditionSheetProps = {
  draft: CreatorDraft;
  page: CreatorPage;
  conditionId: string | null;
  fresh: CreatorCondition | null;
  onSave: (page: CreatorPage) => void;
  onClose: () => void;
};

const TicketPerforation = () => (
  <div aria-hidden className="relative h-3 overflow-hidden bg-surface">
    <span className="absolute inset-x-3 top-1/2 border-t border-dashed border-line" />
    <span className="absolute top-0 -left-1.5 size-3 rounded-full border border-line bg-surface" />
    <span className="absolute top-0 -right-1.5 size-3 rounded-full border border-line bg-surface" />
  </div>
);

export const ConditionSheet = ({ draft, page: saved, conditionId, fresh, onSave, onClose }: ConditionSheetProps) => {
  const { t } = useI18n();
  const [picking, setPicking] = useState<Branch | null>(null);
  const [work, setWork] = useState<CreatorPage | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [openCheck, setOpenCheck] = useState<number | null>(0);
  const [openActions, setOpenActions] = useState<Record<Branch, string | null>>({
    actions: null,
    elseActions: null
  });
  const page = work ?? saved;
  const onChange = setWork;

  useEffect(() => {
    const nextPage = conditionId ? (fresh ? { ...saved, conditions: [...saved.conditions, fresh] } : saved) : null;
    setWork(nextPage);

    const target = nextPage?.conditions.find((entry) => entry.id === conditionId);
    setOpenCheck(target ? initialOpenCheck([target, ...target.extraChecks]) : 0);
    setOpenActions({
      actions: target ? initialOpenAction(target.actions) : null,
      elseActions: target ? initialOpenAction(target.elseActions) : null
    });
  }, [conditionId]);

  const base = draft.baseLocale;
  const locales = writtenLocales(draft);
  const [locale, setLocale] = useEditLocale(`page:${page.id}`, locales, base);
  const condition = page.conditions.find((entry) => entry.id === conditionId);

  const setCondition = (next: CreatorCondition, nextPage: CreatorPage = page) =>
    onChange({
      ...nextPage,
      conditions: nextPage.conditions.map((entry) => (entry.id === next.id ? next : entry))
    });

  const close = () => {
    setPicking(null);
    onClose();
  };

  const save = () => {
    if (work) onSave(work);
    close();
  };

  const remove = () => {
    if (!fresh) onSave({
      ...saved,
      conditions: saved.conditions.filter((entry) => entry.id !== conditionId)
    });
    close();
  };

  const addAction = (kind: CreatorConditionActionKind) => {
    if (!condition || !picking) return;

    const created = createConditionAction(kind, page);
    setCondition({
      ...condition,
      [picking]: [...condition[picking], created]
    });
    setOpenActions((current) => ({
      ...current,
      [picking]: created.id
    }));
    setPicking(null);
  };

  const actionList = (current: CreatorCondition, branch: Branch, add: {
    label: string;
    hint: string;
    icon: ReactNode;
  }) => {
    const replace = (action: CreatorConditionAction, nextPage: CreatorPage = page) => {
      const latest = nextPage.conditions.find((entry) => entry.id === current.id) ?? current;
      setCondition(
        {
          ...latest,
          [branch]: latest[branch].map((entry) => (entry.id === action.id ? action : entry))
        },
        nextPage
      );
    };
    const addTile = (disabled: boolean, bare: boolean) => (
      <ConditionAddTile icon={add.icon} label={add.label} hint={add.hint} disabled={disabled} bare={bare} onClick={() => setPicking(branch)} />
    );
    const branchActions = current[branch];
    const collapsible = branchActions.length > 1;
    const expandedId = openActions[branch];
    return (
      <div className="flex flex-col gap-2">
        {branchActions.map((action, position) => (
          <ConditionActionCard
            key={action.id}
            page={page}
            action={action}
            locale={locale}
            base={base}
            open={collapsible ? expandedId === action.id : true}
            onToggle={
              collapsible
                ? () =>
                    setOpenActions((state) => ({
                      ...state,
                      [branch]: toggleOpenAction(state[branch], action.id, branchActions.length)
                    }))
                : undefined
            }
            onChange={replace}
            onRemove={() => {
              const remaining = branchActions.filter((entry) => entry.id !== action.id);
              setCondition({
                ...current,
                [branch]: remaining
              });
              setOpenActions((state) => ({
                ...state,
                [branch]: openActionAfterRemove(state[branch], remaining)
              }));
            }}
            footer={position === branchActions.length - 1 ? addTile(branchActions.length >= CONDITION_ACTIONS_MAX, true) : undefined}
          />
        ))}
        {branchActions.length === 0 && addTile(false, false)}
      </div>
    );
  };

  const setCheck = (current: CreatorCondition, position: number, next: CreatorConditionCheck) =>
    setCondition(
      position === 0 ? { ...current, ...next } : { ...current, extraChecks: current.extraChecks.map((entry, index) => (index === position - 1 ? next : entry)) }
    );

  const tests = (current: CreatorCondition) => {
    const checks = [current, ...current.extraChecks];
    const collapsible = checks.length > 1;
    return (
      <div className="flex flex-col">
        {collapsible && (
          <>
            <div className="flex min-h-12 flex-wrap items-center gap-2 rounded-t-md border border-b-0 border-line bg-surface px-3 py-2 text-label-lg font-medium text-ink">
              <Keyword tone="if">{t("creator.conditions.if")}</Keyword>
              <div className="w-fit">
                <Select
                  value={current.join}
                  options={JOINS.map((value) => ({
                    value,
                    label: t(`creator.conditions.join.${value}.choice`)
                  }))}
                  onChange={(value) =>
                    setCondition({
                      ...current,
                      join: JOINS.find((join) => join === value) ?? current.join
                    })
                  }
                  aria-label={t("creator.conditions.join")}
                />
              </div>
              <span className="min-w-0">{t(`creator.conditions.join.${current.join}.sentence`)}</span>
            </div>
            <TicketPerforation />
          </>
        )}
        {checks.map((check, position) => (
          <div key={position} className="flex flex-col">
            {position > 0 && <TicketPerforation />}
            <ConditionTest
              joinTop={collapsible}
              joinBottom={position < checks.length - 1}
              page={page}
              condition={check}
              open={collapsible ? openCheck === position : true}
              onToggle={collapsible ? () => setOpenCheck((state) => toggleOpenCheck(state, position, checks.length)) : undefined}
              heading={collapsible ? null : <Keyword tone="if">{t("creator.conditions.if")}</Keyword>}
              footer={
                position === checks.length - 1 ? (
                  <ConditionAddTile
                    bare
                    icon={<RiFilter3Line className="size-[18px] text-muted" />}
                    label={t("creator.conditions.addTest")}
                    hint={t("creator.conditions.addTestHint")}
                    disabled={checks.length >= CONDITION_CHECKS_MAX}
                    onClick={() => {
                      setCondition({
                        ...current,
                        extraChecks: [
                          ...current.extraChecks,
                          createConditionCheck(page.variables[0]?.id ?? current.variableId)
                        ]
                      });
                      setOpenCheck(checks.length);
                    }}
                  />
                ) : undefined
              }
              onChange={(next) => setCheck(current, position, next)}
              onRemove={
                position === 0
                  ? undefined
                  : () => {
                      const remaining = current.extraChecks.filter((_, index) => index !== position - 1);
                      setCondition({
                        ...current,
                        extraChecks: remaining
                      });
                      setOpenCheck((state) => openCheckAfterRemove(state, position, 1 + remaining.length));
                    }
              }
            />
          </div>
        ))}
      </div>
    );
  };

  return (
    <>
      <Sheet
        open={Boolean(condition) && !confirming}
        onClose={close}
        hideClose={Boolean(picking)}
        title={picking ? t("creator.conditions.pickTitle") : t("creator.conditions.sheetTitle")}
        description={picking ? t("creator.conditions.pickHint") : undefined}
        closeLabel={t("action.close")}
        footer={
          picking ? (
            <Button variant="secondary" className="flex-1" icon={<RiArrowLeftLine className="size-4" />} onClick={() => setPicking(null)}>
              {t("creator.conditions.back")}
            </Button>
          ) : (
            <>
              <Button variant="danger" className="flex-1" onClick={() => (fresh ? remove() : setConfirming(true))}>
                {t("creator.conditions.remove")}
              </Button>
              <Button className="flex-1" onClick={save}>
                {t("creator.conditions.done")}
              </Button>
            </>
          )
        }
      >
        {condition && picking && <ConditionPicker page={page} taken={condition[picking].map((action) => action.kind)} onPick={addAction} />}
        {condition && !picking && (
          <div className="flex flex-col gap-5">
            <CreatorLocaleTabs locales={locales} value={locale} base={base} onChange={setLocale} />
            <Rail>
              <RailStep tone="if">{tests(condition)}</RailStep>
              <RailStep tone="then">
                <Keyword tone="then">{t("creator.conditions.then")}</Keyword>
                {actionList(condition, "actions", {
                  icon: <RiFlashlightLine className="size-[18px] text-muted" />,
                  label: t("creator.conditions.addAction"),
                  hint: t("creator.conditions.addActionHint")
                })}
              </RailStep>
              <RailStep tone="else">
                <Keyword tone="else">{t("creator.conditions.else")}</Keyword>
                {actionList(condition, "elseActions", {
                  icon: <RiGitBranchLine className="size-[18px] text-muted" />,
                  label:
                    condition.elseActions.length > 0
                      ? t("creator.conditions.addAction")
                      : t("creator.conditions.addElse"),
                  hint: t("creator.conditions.elseHint")
                })}
              </RailStep>
            </Rail>
          </div>
        )}
      </Sheet>
      <ConfirmDeleteSheet
        open={confirming}
        title={t("creator.conditions.deleteTitle")}
        description={t("creator.conditions.deleteDescription")}
        onConfirm={remove}
        onClose={() => setConfirming(false)}
      />
    </>
  );
};