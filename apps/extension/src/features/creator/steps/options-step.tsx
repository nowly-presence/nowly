import { useState } from "react";
import { textIn } from "@nowly/presence-creator/creator-draft";
import { addOption, createOption, OPTIONS_MAX, removeOption } from "@nowly/presence-creator/creator-options";
import type { CreatorDraft, CreatorOption } from "@nowly/presence-creator/creator-types";
import { useI18n } from "@/hooks/i18n-provider";
import { ItemList, ItemRow } from "@/features/creator/item-list";
import { OptionEditor } from "@/features/creator/options/option-editor";
import { ConfirmDeleteSheet } from "@/features/creator/pages/confirm-delete-sheet";
import { DuplicatePageSheet } from "@/features/creator/pages/duplicate-page-sheet";
import type { DraftUpdate } from "@/features/creator/use-draft-editor";

type OptionsStepProps = {
  draft: CreatorDraft;
  update: DraftUpdate;
  editingId: string | null;
  onEdit: (id: string | null) => void;
};

const MENU_ACTIONS = {
  duplicate: "duplicate",
  delete: "delete"
} as const;

export const OptionsStep = ({ draft, update, editingId, onEdit }: OptionsStepProps) => {
  const { t } = useI18n();
  const editing = draft.options.find((option) => option.id === editingId);
  const [duplicating, setDuplicating] = useState<CreatorOption | null>(null);
  const [deleting, setDeleting] = useState<CreatorOption | null>(null);

  const titleOf = (option: CreatorOption) => textIn(option.label, draft.baseLocale) || option.name || t("creator.options.untitled");
  const isBlank = (option: CreatorOption) => !Object.values(option.label).some(Boolean) && !Object.values(option.description).some(Boolean);

  if (editing) {
    return (
      <OptionEditor
        draft={draft}
        option={editing}
        onChange={(option: CreatorOption) =>
          update((current) => ({
            ...current,
            options: current.options.map((entry) => (entry.id === option.id ? option : entry))
          }))
        }
      />
    );
  }

  const add = () => {
    const added = addOption(draft, createOption("boolean"));
    update({ options: added.draft.options });
    onEdit(added.option.id);
  };

  const duplicate = (name: string) => {
    if (!duplicating) return;

    const copy = addOption(draft, {
      ...structuredClone(duplicating),
      id: createOption(duplicating.type).id,
      label: {
        ...duplicating.label,
        [draft.baseLocale]: name
      }
    });
    update({ options: copy.draft.options });
    setDuplicating(null);
    onEdit(copy.option.id);
  };

  return (
    <>
      <ItemList
        title={t("creator.options.sectionTitle")}
        addLabel={t("creator.options.add")}
        onAdd={add}
        addDisabled={draft.options.length >= OPTIONS_MAX}
        emptyTitle={t("creator.options.emptyTitle")}
        emptyDescription={t("creator.options.emptyDescription")}
        empty={draft.options.length === 0}
        footer={<span className="text-label-md text-muted">{t("creator.options.usage")}</span>}
      >
        {draft.options.map((option) => {
          const title = titleOf(option);
          return (
            <ItemRow
              key={option.id}
              title={title}
              description={t(`creator.options.type.${option.type}`)}
              menuLabel={t("creator.pages.actions", { name: title })}
              menuItems={[
                {
                  value: MENU_ACTIONS.duplicate,
                  label: t("creator.pages.duplicateAction")
                },
                {
                  value: MENU_ACTIONS.delete,
                  label: t("action.delete")
                }
              ]}
              onSelect={(value) => {
                if (value === MENU_ACTIONS.duplicate) setDuplicating(option);
                else if (isBlank(option)) update((current) => removeOption(current, option.id));
                else setDeleting(option);
              }}
              onOpen={() => onEdit(option.id)}
            />
          );
        })}
      </ItemList>
      <DuplicatePageSheet
        page={duplicating ? { name: titleOf(duplicating) } : null}
        title={t("creator.options.duplicateTitle")}
        onConfirm={duplicate}
        onClose={() => setDuplicating(null)}
      />
      <ConfirmDeleteSheet
        open={deleting !== null}
        title={t("creator.options.deleteTitle", { name: deleting ? titleOf(deleting) : "" })}
        description={t("creator.options.deleteDescription")}
        onConfirm={() => deleting && update((current) => removeOption(current, deleting.id))}
        onClose={() => setDeleting(null)}
      />
    </>
  );
};