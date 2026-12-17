import { useI18n } from "@/hooks/i18n-provider";
import type { CreatorActivityType, CreatorDraft, CreatorPage } from "@nowly/presence-creator/creator-types";
import { Field } from "@/ui/field";
import { Frame } from "@/ui/frame";
import { Input } from "@/ui/input";
import { OptionCards } from "@/ui/option-cards";
import { ACTIVITY_META, ACTIVITY_TYPES } from "@/features/creator/pages/activity-type-meta";
import { PageAddressField } from "@/features/creator/pages/page-address-field";

type PageIdentityProps = {
  draft: CreatorDraft;
  page: CreatorPage;
  onChange: (page: CreatorPage) => void;
};

export const PageIdentityFrame = (props: PageIdentityProps) => {
  const { t } = useI18n();

  return (
    <Frame title={t("creator.page.frameTitle")} description={t("creator.page.frameDescription")}>
      <PageIdentityFields {...props} />
    </Frame>
  );
};

export const PageIdentityFields = ({ draft, page, onChange }: PageIdentityProps) => {
  const { t } = useI18n();
  const set = (partial: Partial<CreatorPage>) => onChange({ ...page, ...partial });

  return (
    <>
      <Field label={t("creator.page.name")}>
        <Input value={page.name} onChange={(event) => set({ name: event.target.value })} placeholder={t("creator.page.namePlaceholder")} maxLength={40} />
      </Field>

      <PageAddressField domain={draft.domains[0] ?? "example.com"} page={page} onChange={onChange} />

      <Field label={t("creator.page.activityType")}>
        <OptionCards<CreatorActivityType>
          label={t("creator.page.activityType")}
          value={page.activityType}
          onValueChange={(value) => set({ activityType: value })}
          options={ACTIVITY_TYPES.map((value) => ({
            value,
            label: t(ACTIVITY_META[value].label),
            description: t(ACTIVITY_META[value].hint),
            icon: ACTIVITY_META[value].icon
          }))}
        />
      </Field>
    </>
  );
};