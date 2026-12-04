import { useEffect, useState, type ReactNode } from "react";
import { RiArrowLeftLine, RiFilter3Line, RiFlashlightLine, RiGitBranchLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { CONDITION_ACTIONS_MAX, CONDITION_CHECKS_MAX, createConditionAction, createConditionCheck } from "@nowly/presence-creator/creator-conditions";
import { writtenLocales } from "@nowly/presence-creator/creator-files";
import type { CreatorCondition, CreatorConditionAction, CreatorConditionActionKind, CreatorConditionCheck, CreatorConditionJoin, CreatorDraft, CreatorPage } from "@nowly/presence-creator/creator-types";
import { Button } from "@/ui/button";
import { Segmented } from "@/ui/segmented";
import { Sheet } from "@/ui/sheet";
import { CreatorLocaleTabs, useEditLocale } from "@/features/creator/creator-locale-tabs";
import { ConditionActionCard } from "@/features/creator/pages/conditions/condition-action-card";
import { Keyword } from "@/components/shared/condition-rule-block";
import { ConditionAddTile } from "@/features/creator/pages/conditions/condition-add-tile";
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

export const ConditionSheet = ({ draft, page: saved, conditionId, fresh, onSave, onClose }: ConditionSheetProps) => {
  const { t } = useI18n();
  const [picking, setPicking] = useState<Branch | null>(null);
  const [work, setWork] = useState<CreatorPage | null>(null);
  const page = work ?? saved;
  const onChange = setWork;

  useEffect(() => {
    setWork(conditionId ? (fresh ? { ...saved, conditions: [...saved.conditions, fresh] } : saved) : null);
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

    setCondition({
      ...condition,
      [picking]: [
        ...condition[picking],
        createConditionAction(kind, page)
      ]
    });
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
    return (
      <div className="flex flex-col gap-2">
        {current[branch].map((action, position) => (
          <ConditionActionCard
            key={action.id}
            page={page}
            action={action}
            locale={locale}
            base={base}
            onChange={replace}
            onRemove={() =>
              setCondition({
                ...current,
                [branch]: current[branch].filter((entry) => entry.id !== action.id)
              })
            }
            footer={position === current[branch].length - 1 ? addTile(current[branch].length >= CONDITION_ACTIONS_MAX, true) : undefined}
          />
        ))}
        {current[branch].length === 0 && addTile(false, false)}
      </div>
    );
  };

  const setCheck = (current: CreatorCondition, position: number, next: CreatorConditionCheck) =>
    setCondition(
      position === 0 ? { ...current, ...next } : { ...current, extraChecks: current.extraChecks.map((entry, index) => (index === position - 1 ? next : entry)) }
    );

  const tests = (current: CreatorCondition) => {
    const checks = [current, ...current.extraChecks];
    return (
      <div className="flex flex-col gap-5">
        {checks.map((check, position) => (
          <div key={position} className="flex flex-col gap-5">
            {position === 1 && (
              <Segmented<CreatorConditionJoin>
                label={t("creator.conditions.join")}
                value={current.join}
                options={JOINS.map((value) => ({
                  value,
                  label: t(`creator.conditions.join.${value}`)
                }))}
                onChange={(join) => setCondition({ ...current, join })}
              />
            )}
            <ConditionTest
              page={page}
              condition={check}
              heading={
                <Keyword tone="if">
                  {position === 0
                    ? t("creator.conditions.if")
                    : t(`creator.conditions.join.${current.join}`)}
                </Keyword>
              }
              footer={
                position === checks.length - 1 ? (
                  <ConditionAddTile
                    bare
                    icon={<RiFilter3Line className="size-[18px] text-muted" />}
                    label={t("creator.conditions.addTest")}
                    hint={t("creator.conditions.addTestHint")}
                    disabled={checks.length >= CONDITION_CHECKS_MAX}
                    onClick={() =>
                      setCondition({
                        ...current,
                        extraChecks: [
                          ...current.extraChecks,
                          createConditionCheck(page.variables[0]?.id ?? current.variableId)
                        ]
                      })
                    }
                  />
                ) : undefined
              }
              onChange={(next) => setCheck(current, position, next)}
              onRemove={
                position === 0
                  ? undefined
                  : () =>
                      setCondition({
                        ...current,
                        extraChecks: current.extraChecks.filter((_, index) => index !== position - 1)
                      })
              }
            />
          </div>
        ))}
      </div>
    );
  };

  return (
    <Sheet
      open={Boolean(condition)}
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
            <Button variant="danger" className="flex-1" onClick={remove}>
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
  );
};