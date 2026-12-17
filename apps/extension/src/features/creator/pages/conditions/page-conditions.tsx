import { useState } from "react";
import { RiAddLine, RiArrowDownSLine, RiArrowRightSLine, RiInformationLine, RiSettings3Line } from "@remixicon/react";
import { readableName } from "@/lib/readable-name";
import { useI18n } from "@/hooks/i18n-provider";
import { isImageVariable } from "@nowly/presence-creator/creator-activity";
import { CONDITIONS_PER_PAGE_MAX, conditionChecks, conditionVariable, createCondition, operatorNeedsValue } from "@nowly/presence-creator/creator-conditions";
import { pageWithOptions } from "@nowly/presence-creator/creator-options";
import type { CreatorCondition, CreatorDraft, CreatorPage } from "@nowly/presence-creator/creator-types";
import { Button } from "@/ui/button";

import { Frame } from "@/ui/frame";
import { cn } from "@/ui/cn";
import { Keyword, RuleBlock } from "@/components/shared/condition-rule-block";
import { shouldCollapseCondition } from "@/features/creator/pages/conditions/condition-collapse";
import { ConditionSheet } from "@/features/creator/pages/conditions/condition-sheet";

export const PageConditions = ({ draft, page: saved, onChange: commit }: {
  draft: CreatorDraft;
  page: CreatorPage;
  onChange: (page: CreatorPage) => void;
}) => {
  const { t } = useI18n();
  const [editing, setEditing] = useState<{
    id: string;
    fresh: CreatorCondition | null;
  } | null>(null);
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const page = pageWithOptions(draft, saved);
  const save = (next: CreatorPage) =>
    commit({
      ...next,
      variables: next.variables.filter((variable) => variable.source.kind !== "option")
    });
  const firstVariable = page.variables.find((variable) => !isImageVariable(variable, page)) ?? page.variables[0];

  const addCondition = () => {
    if (!firstVariable) return;

    const condition = createCondition(firstVariable.id);
    setEditing({
      id: condition.id,
      fresh: condition
    });
  };

  const add = firstVariable && (
    <Button size="sm" icon={<RiAddLine className="size-3.5" />} disabled={page.conditions.length >= CONDITIONS_PER_PAGE_MAX} onClick={addCondition}>
      {t("creator.conditions.add")}
    </Button>
  );

  return (
    <Frame
      title={t("creator.conditions.title")}
      description={t(firstVariable ? "creator.conditions.description" : "creator.conditions.needsElement")}
      empty={page.conditions.length === 0}
      padded={false}
      action={add}
      footer={
        page.conditions.length > 1 ? (
          <span className="flex items-center gap-1.5 text-label-md text-muted">
            <RiInformationLine className="size-4 shrink-0" />
            {t("creator.conditions.order")}
          </span>
        ) : undefined
      }
    >
      {page.conditions.map((condition, index) => {
        const expanded = toggled[condition.id] ?? !shouldCollapseCondition(condition, page.conditions.length);
        const firstCheck = conditionChecks(condition)[0];
        const firstVar = conditionVariable(page, firstCheck);
        const firstValue =
          firstCheck.operator === "between"
            ? t("creator.conditions.between", {
                min: firstCheck.value,
                max: firstCheck.valueMax
              })
            : firstCheck.value;
        const totalActions = condition.actions.length + condition.elseActions.length;

        return (
          <div key={condition.id} className={cn("flex gap-2 p-3", expanded ? "items-start" : "items-center")}>
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() =>
                setToggled({
                  ...toggled,
                  [condition.id]: !expanded
                })
              }
              className={cn("flex min-w-0 flex-1 gap-2 text-left", expanded ? "items-start" : "items-center")}
            >
              <span className={cn("shrink-0 text-muted", expanded && "mt-1")}>
                {expanded ? <RiArrowDownSLine className="size-4" /> : <RiArrowRightSLine className="size-4" />}
              </span>
              {expanded ? (
                <div className="min-w-0 flex-1">
                  <RuleBlock page={page} condition={condition} index={index} base={draft.baseLocale} />
                </div>
              ) : (
                <div className={cn("flex min-w-0 flex-1 items-center gap-1.5", condition.elseActions.length > 0 && "flex-wrap")}>
                  <span className="mr-0.5 text-label-sm font-medium text-muted tabular-nums">{index + 1}</span>
                  <Keyword tone="if">{t("creator.conditions.if")}</Keyword>
                  <span className="min-w-0 truncate text-label-md font-medium text-ink">
                    {firstVar ? readableName(firstVar.name) : "?"} {t(`creator.conditions.op.${firstCheck.operator}`)}
                    {operatorNeedsValue(firstCheck.operator) ? ` ${firstValue || "?"}` : ""}
                  </span>
                  {condition.extraChecks.length > 0 && (
                    <span className="inline-flex h-6 items-center rounded-md bg-hover px-1.5 text-label-sm font-medium text-muted tabular-nums">
                      +{condition.extraChecks.length}
                    </span>
                  )}
                  {totalActions > 0 && (
                    <span className="inline-flex items-center gap-1 text-label-sm text-muted tabular-nums">
                      <Keyword tone="then">{t("creator.conditions.then")}</Keyword>
                      {condition.actions.length}
                      {condition.elseActions.length > 0 && (
                        <>
                          <Keyword tone="else">{t("creator.conditions.else")}</Keyword>
                          {condition.elseActions.length}
                        </>
                      )}
                    </span>
                  )}
                </div>
              )}
            </button>
            <Button
              variant="secondary"
              size="icon-sm"
              className={cn("shrink-0", expanded && "-mt-1")}
              aria-label={t("creator.conditions.edit")}
              onClick={() =>
                setEditing({
                  id: condition.id,
                  fresh: null
                })
              }
            >
              <RiSettings3Line className="size-4" />
            </Button>
          </div>
        );
      })}
      <ConditionSheet
        draft={draft}
        page={page}
        conditionId={editing?.id ?? null}
        fresh={editing?.fresh ?? null}
        onSave={save}
        onClose={() => setEditing(null)}
      />
    </Frame>
  );
};