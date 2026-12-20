import { RiAddLine, RiInformationLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { BUTTON_ACTION_KINDS } from "@nowly/presence-creator/creator-conditions";
import type { CreatorConditionActionKind, CreatorPage } from "@nowly/presence-creator/creator-types";
import { Group } from "@/ui/card";
import { IconTile } from "@/ui/icon-tile";
import { Row } from "@/ui/row";
import { ACTION_GROUPS, ACTION_META } from "@/components/shared/condition-action-meta";

const KINDS = Object.keys(ACTION_META) as CreatorConditionActionKind[];

const isDisabled = (kind: CreatorConditionActionKind, taken: CreatorConditionActionKind[]) => kind === "activityType" && taken.includes("activityName");

export const ConditionPicker = ({ page, taken, onPick }: {
  page: CreatorPage;
  taken: CreatorConditionActionKind[];
  onPick: (kind: CreatorConditionActionKind) => void;
}) => {
  const { t } = useI18n();
  const hasButtons = page.buttons.length > 0;
  const available = KINDS.filter((kind) => hasButtons || !BUTTON_ACTION_KINDS.includes(kind));

  return (
    <div className="flex flex-col gap-4">
      {ACTION_GROUPS.map((group) => {
        const kinds = available.filter((kind) => ACTION_META[kind].group === group);

        if (kinds.length === 0) return null;

        return (
          <div key={group} className="flex flex-col gap-1.5">
            <h4 className="px-1 text-label-md font-medium text-muted">{t(`creator.conditions.group.${group}`)}</h4>
            <Group>
              {kinds.map((kind) => {
                const disabled = isDisabled(kind, taken);
                return (
                  <Row
                    key={kind}
                    className={disabled ? "opacity-50" : undefined}
                    leading={<IconTile icon={ACTION_META[kind].icon} />}
                    title={t(`creator.conditions.action.${kind}.label`)}
                    description={t(`creator.conditions.action.${kind}.hint`)}
                    trailing={disabled ? undefined : <RiAddLine className="size-4 text-primary" aria-hidden />}
                    onClick={disabled ? undefined : () => onPick(kind)}
                  />
                );
              })}
            </Group>
          </div>
        );
      })}
      {!hasButtons && (
        <p className="flex items-start gap-2 px-1 text-label-md text-muted">
          <RiInformationLine className="mt-px size-4 shrink-0" aria-hidden />
          {t("creator.conditions.buttonsInfo")}
        </p>
      )}
    </div>
  );
};