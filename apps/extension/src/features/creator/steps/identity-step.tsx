import { useMemo, useState } from "react";
import { RiAddLine, RiCloseLine, RiGlobalLine } from "@remixicon/react";
import { Tool } from "@/components/shared/tool";
import { DiscordAppField } from "@/components/shared/discord-app-field";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { CATEGORIES, categoryKey } from "@/lib/presence-categories";
import { CREATOR_DEFAULT_COLOR, FEATURE_MAX_LENGTH, FEATURES_MAX, isValidDomain, normalizeDomain, textIn } from "@nowly/presence-creator/creator-draft";
import { writtenLocales } from "@nowly/presence-creator/creator-files";
import type { CreatorCategory, CreatorDraft, LocalizedText } from "@nowly/presence-creator/creator-types";
import { DESCRIPTION_MAX_LENGTH, issuesForStep, LONG_DESCRIPTION_MAX_LENGTH, validateDraft } from "@nowly/presence-creator/creator-validation";
import { urlMatchesPresence } from "@/shared/url-patterns";
import type { LongLocale } from "@/shared/locales";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";
import { ColorPicker } from "@/ui/color-picker";
import { Field } from "@/ui/field";
import { Frame } from "@/ui/frame";
import { InputGroup, InputGroupBlock, InputGroupButton, InputGroupCounter, InputGroupFooter, InputGroupInput, InputGroupTextarea } from "@/ui/input-group";
import { Select } from "@/ui/select";
import { CreatorLocaleSelect, useEditLocale } from "@/features/creator/locale-tabs";
import type { DraftUpdate } from "@/features/creator/use-draft-editor";

const NAME_MAX_LENGTH = 40;
const LONG_DESCRIPTION_ROWS = 4;

const isCategory = (value: string): value is CreatorCategory => (CATEGORIES as string[]).includes(value);

const setText = (text: LocalizedText, locale: LongLocale, value: string): LocalizedText => ({
  ...text,
  [locale]: value
});

export const IdentityStep = ({ draft, update }: {
  draft: CreatorDraft;
  update: DraftUpdate;
}) => {
  const { t } = useI18n();
  const { state } = useExtensionState();
  const [domainInput, setDomainInput] = useState("");
  const base = draft.baseLocale;
  const locales = writtenLocales(draft);
  const [active, setLocale] = useEditLocale(locales, base);
  const incomplete = useMemo(() => new Set(issuesForStep(validateDraft(draft), "identity").flatMap((issue) => (issue.locale ? [issue.locale] : []))), [draft]);
  const currentHost = state.tab.hostname;
  const suggestHost =
    currentHost && !state.catalog.items.some((item) => urlMatchesPresence(`https://${currentHost}/`, item.url)) ? normalizeDomain(currentHost) : null;
  const translating = active !== base;
  const hintFor = (text: LocalizedText, fallback: string) => (translating ? textIn(text, base) || fallback : fallback);
  const description = draft.description[active] ?? "";
  const longDescription = draft.longDescription[active] ?? "";
  const name = draft.name.trim() || "Example";

  const addDomain = (value: string) => {
    const domain = normalizeDomain(value);

    if (!domain || draft.domains.includes(domain)) return setDomainInput("");

    update((current) => ({
      ...current,
      domains: [...current.domains, domain]
    }));
    setDomainInput("");
  };

  const localeSelect = <CreatorLocaleSelect locales={locales} value={active} onChange={setLocale} incomplete={incomplete} />;

  return (
    <div className="flex flex-col gap-3">
      {draft.translationMode === "auto" && locales.length > 1 && (
        <p className="rounded-md bg-primary-soft px-3 py-2.5 text-label-md text-primary">{t("creator.texts.autoNotice")}</p>
      )}

      <Frame title={t("creator.identity.basics")} description={t("creator.identity.basicsHint")} action={localeSelect}>
        <Tool name="set_name">
          <Field label={t("creator.identity.name")} hint={t(draft.baseRevision === undefined ? "creator.identity.nameHint" : "creator.identity.nameLocked")}>
            <InputGroup>
              <InputGroupInput
                value={draft.name}
                disabled={draft.baseRevision !== undefined}
                onChange={(event) => update({ name: event.target.value })}
                placeholder={t("creator.identity.namePlaceholder")}
                maxLength={NAME_MAX_LENGTH}
              />
              <InputGroupCounter length={draft.name.length} max={NAME_MAX_LENGTH} />
            </InputGroup>
          </Field>
        </Tool>
        <Tool name="set_description">
          <Field label={t("creator.texts.short")} hint={t("creator.texts.descriptionHint")} invalid={description.length > DESCRIPTION_MAX_LENGTH}>
            <InputGroup>
              <InputGroupInput
                value={description}
                onChange={(event) =>
                  update((current) => ({
                    ...current,
                    description: setText(current.description, active, event.target.value)
                  }))
                }
                placeholder={hintFor(draft.description, t("creator.texts.descriptionPlaceholder", { name }))}
              />
              <InputGroupCounter length={description.length} max={DESCRIPTION_MAX_LENGTH} />
            </InputGroup>
          </Field>
        </Tool>

        <Tool name="set_long_description">
          <Field
            label={t("creator.texts.longDescription")}
            hint={t("creator.texts.longDescriptionHint")}
            optional={t("creator.texts.optional")}
            invalid={longDescription.length > LONG_DESCRIPTION_MAX_LENGTH}
          >
            <InputGroupBlock>
              <InputGroupTextarea
                rows={LONG_DESCRIPTION_ROWS}
                value={longDescription}
                onChange={(event) =>
                  update((current) => ({
                    ...current,
                    longDescription: setText(current.longDescription, active, event.target.value)
                  }))
                }
                placeholder={hintFor(draft.longDescription, t("creator.texts.longDescriptionPlaceholder", { name }))}
              />
              <InputGroupFooter className={longDescription.length > LONG_DESCRIPTION_MAX_LENGTH ? "text-danger" : undefined}>
                {longDescription.length}/{LONG_DESCRIPTION_MAX_LENGTH}
              </InputGroupFooter>
            </InputGroupBlock>
          </Field>
        </Tool>

        <Tool name="set_color">
          <Field label={t("creator.identity.color")} hint={t("creator.identity.colorHint")}>
            <ColorPicker
              value={draft.color}
              onChange={(color) => update({ color })}
              placeholder={CREATOR_DEFAULT_COLOR}
              label={t("creator.identity.color")}
              hueLabel={t("creator.identity.hue")}
              pickLabel={t("creator.identity.pickColor")}
            />
          </Field>
        </Tool>
      </Frame>

      <Frame title={t("creator.identity.domains")} description={t("creator.identity.domainsHint")}>
        <Tool name="set_domains">
          <Field label={t("creator.identity.address")} hint={t("creator.identity.addressHint")}>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                addDomain(domainInput);
              }}
            >
              <InputGroup>
                <InputGroupInput value={domainInput} onChange={(event) => setDomainInput(event.target.value)} placeholder="example.com" spellCheck={false} />
                <InputGroupButton label={t("creator.identity.addDomain")} onClick={() => addDomain(domainInput)}>
                  <RiAddLine className="size-4" />
                </InputGroupButton>
              </InputGroup>
            </form>
            {suggestHost && !draft.domains.includes(suggestHost) && (
              <Button variant="link" className="self-start" icon={<RiGlobalLine className="size-3.5" />} onClick={() => addDomain(suggestHost)}>
                {t("creator.identity.useCurrent", { domain: suggestHost })}
              </Button>
            )}
            {draft.domains.length > 0 && (
              <ul className="flex flex-col gap-1.5">
                {draft.domains.map((domain) => (
                  <li key={domain} className="flex items-center gap-2.5 rounded-md bg-hover py-1 pr-1 pl-2">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-sm bg-surface text-muted [&>svg]:size-3.5">
                      <RiGlobalLine />
                    </span>
                    <span className={cn("min-w-0 flex-1 truncate text-body-sm", !isValidDomain(domain) && "text-danger")}>{domain}</span>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("creator.identity.removeDomain", { domain })}
                      onClick={() =>
                        update((current) => ({
                          ...current,
                          domains: current.domains.filter((value) => value !== domain)
                        }))
                      }
                    >
                      <RiCloseLine className="size-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Field>
        </Tool>

        <Tool name="set_category">
          <Field label={t("creator.identity.category")}>
            <Select
              aria-label={t("creator.identity.category")}
              value={draft.category}
              onChange={(value) => {
                if (isCategory(value)) update({ category: value });
              }}
              options={CATEGORIES.map((value) => ({
                value,
                label: t(categoryKey(value))
              }))}
            />
          </Field>
        </Tool>
      </Frame>

      <Tool name="add_feature">
        <Frame
          title={t("creator.texts.features")}
          description={t("creator.texts.featuresHint", { max: FEATURES_MAX })}
          action={localeSelect}
          footer={
            <>
              <Button
                size="sm"
                variant="link"
                className="ml-auto"
                icon={<RiAddLine className="size-3.5" />}
                disabled={draft.features.length >= FEATURES_MAX}
                onClick={() =>
                  update((current) => ({
                    ...current,
                    features: [
                      ...current.features,
                      {}
                    ]
                  }))
                }
              >
                {t("creator.texts.addFeature")}
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-2">
            {draft.features.map((feature, index) => {
              const value = feature[active] ?? "";
              return (
                <InputGroup key={index}>
                  <InputGroupInput
                    aria-label={t("creator.texts.featureLabel", { index: index + 1 })}
                    value={value}
                    maxLength={FEATURE_MAX_LENGTH}
                    placeholder={hintFor(feature, t(index === 0 ? "creator.texts.featurePlaceholder" : "creator.texts.featurePlaceholderMore"))}
                    onChange={(event) =>
                      update((current) => ({
                        ...current,
                        features: current.features.map((item, position) => (position === index ? setText(item, active, event.target.value) : item))
                      }))
                    }
                  />
                  <InputGroupCounter length={value.length} max={FEATURE_MAX_LENGTH} />
                  {draft.features.length > 1 && (
                    <InputGroupButton
                      label={t("creator.texts.removeFeature", { index: index + 1 })}
                      onClick={() =>
                        update((current) => ({
                          ...current,
                          features: current.features.filter((_, position) => position !== index)
                        }))
                      }
                    >
                      <RiCloseLine className="size-4" />
                    </InputGroupButton>
                  )}
                </InputGroup>
              );
            })}
          </div>
        </Frame>
      </Tool>

      <DiscordAppField framed recommended value={draft.discordAppId} onChange={(discordAppId) => update({ discordAppId })} />
    </div>
  );
};