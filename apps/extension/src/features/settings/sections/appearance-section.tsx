import { useMemo } from "react";
import { RiComputerLine, RiFontSize, RiGlobalLine, RiLayoutRightLine, RiLeafLine, RiMoonLine, RiPaletteLine, RiSparklingLine, RiSunLine, RiTranslate2, RiWindowLine } from "@remixicon/react";
import { FeatureReveal } from "@/components/shared/feature-reveal";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { commonPresenceLocales } from "@/lib/presence-locales";
import { isLocale, isLongLocale, LOCALE_LONG_MAP, LOCALE_NAMES, longLocaleName, PRESENCE_LOCALES, UI_LOCALES } from "@/shared/locales";
import { BACKGROUND_ANIMATION_REVEAL, TEXT_SIZE_REVEAL } from "@/shared/feature-reveal";
import { canChoosePanelMode, resolvePanelMode } from "@/shared/panel-mode";
import type { AppearanceMode, PanelMode, TextSize } from "@/shared/types";
import { Group } from "@/ui/card";
import { FieldRow } from "@/ui/field-row";
import { LocaleFlag } from "@/ui/locale-flag";
import { OptionCards } from "@/ui/option-cards";
import { SwitchRow } from "@/ui/row";
import { Section } from "@/ui/section";
import { Segmented } from "@/ui/segmented";
import { Select, type SelectOption } from "@/ui/select";
import { SettingsIcon } from "@/features/settings/icon";

const PER_PRESENCE = "per-presence";

const optionIconClass = "shrink-0 text-muted";
const iconClass = "size-[18px] text-muted";

export const AppearanceSection = () => {
  const { state, updateSettings } = useExtensionState();
  const { t, preference, setPreference } = useI18n();
  const { settings } = state;
  const presenceLanguage = settings.presenceLanguage ?? PER_PRESENCE;
  const common = useMemo(() => commonPresenceLocales(state.presences), [state.presences]);
  const restricted = common.length < PRESENCE_LOCALES.length;
  const presenceLanguageOptions: SelectOption[] = [
    {
      value: PER_PRESENCE,
      label: t("settings.perPresence"),
      icon: <RiTranslate2 className={optionIconClass} />
    },
    ...PRESENCE_LOCALES.filter((code) => common.includes(code) || code === presenceLanguage).map((code) => ({
      value: code,
      label: longLocaleName(code),
      hint: common.includes(code) ? undefined : t("settings.presenceLanguagePartial"),
      icon: <LocaleFlag locale={code} />
    }))
  ];

  return (
    <Section title={t("settings.appearance")}>
      <Group>
        <FieldRow leading={<SettingsIcon icon={<RiPaletteLine className={iconClass} />} />} title={t("settings.theme")} description={t("settings.themeHint")}>
          <Segmented<AppearanceMode>
            label={t("settings.theme")}
            value={settings.appearance ?? "system"}
            onChange={(value) => void updateSettings({ appearance: value })}
            options={[
              {
                value: "system",
                label: t("settings.themeSystem"),
                icon: <RiComputerLine className="size-4" />
              },
              {
                value: "light",
                label: t("settings.themeLight"),
                icon: <RiSunLine className="size-4" />
              },
              {
                value: "dark",
                label: t("settings.themeDark"),
                icon: <RiMoonLine className="size-4" />
              }
            ]}
          />
        </FieldRow>
        {canChoosePanelMode() && (
          <FieldRow
            leading={<SettingsIcon icon={<RiLayoutRightLine className={iconClass} />} />}
            title={t("settings.panelMode")}
            description={t("settings.panelModeHint")}
          >
            <Segmented<PanelMode>
              label={t("settings.panelMode")}
              value={resolvePanelMode(settings)}
              onChange={(value) => void updateSettings({ panelMode: value })}
              options={[
                {
                  value: "panel",
                  label: t("settings.panelModePanel"),
                  icon: <RiLayoutRightLine className="size-4" />
                },
                {
                  value: "popup",
                  label: t("settings.panelModePopup"),
                  icon: <RiWindowLine className="size-4" />
                }
              ]}
            />
          </FieldRow>
        )}
        <SwitchRow
          leading={<SettingsIcon icon={<RiLeafLine className={iconClass} />} />}
          title={t("settings.seasonalThemes")}
          description={t("settings.seasonalThemesHint")}
          checked={settings.seasonalThemes !== false}
          label={t("settings.seasonalThemes")}
          onChange={(checked) => void updateSettings({ seasonalThemes: checked })}
        />
        <div>
          <FeatureReveal {...BACKGROUND_ANIMATION_REVEAL} chained text={t("reveal.backgroundAnimation")} hint={t("reveal.backgroundAnimationHint")}>
            <SwitchRow
              leading={<SettingsIcon icon={<RiSparklingLine className={iconClass} />} />}
              title={t("settings.backgroundAnimation")}
              description={t("settings.backgroundAnimationHint")}
              checked={settings.backgroundAnimation === true}
              label={t("settings.backgroundAnimation")}
              onChange={(checked) => void updateSettings({ backgroundAnimation: checked })}
            />
          </FeatureReveal>
        </div>
        <FieldRow
          leading={<SettingsIcon icon={<RiFontSize className={iconClass} />} />}
          title={t("settings.textSize")}
          description={t("settings.textSizeHint")}
        >
          <FeatureReveal {...TEXT_SIZE_REVEAL} chained nextId={BACKGROUND_ANIMATION_REVEAL.id} text={t("reveal.textSize")} hint={t("reveal.textSizeHint")}>
            <OptionCards<TextSize>
              label={t("settings.textSize")}
              value={settings.textSize ?? "medium"}
              onValueChange={(value) => void updateSettings({ textSize: value })}
              variant="inline"
              options={[
                {
                  value: "normal",
                  label: t("settings.textSizeNormal"),
                  preview: <span className="text-label-md">Aa</span>
                },
                {
                  value: "medium",
                  label: t("settings.textSizeMedium"),
                  preview: <span className="text-body-sm">Aa</span>
                },
                {
                  value: "large",
                  label: t("settings.textSizeLarge"),
                  preview: <span className="text-body-lg">Aa</span>
                }
              ]}
            />
          </FeatureReveal>
        </FieldRow>
        <FieldRow
          leading={<SettingsIcon icon={<RiGlobalLine className={iconClass} />} />}
          title={t("settings.language")}
          description={t("settings.languageHint")}
          controlClassName="w-44"
        >
          <Select
            aria-label={t("settings.language")}
            value={preference}
            onChange={(value) => {
              setPreference(isLocale(value) ? value : "browser");
            }}
            options={[
              {
                value: "browser",
                label: t("settings.languageBrowser"),
                icon: <RiGlobalLine className={optionIconClass} />
              },
              ...UI_LOCALES.map((code) => ({
                value: code,
                label: LOCALE_NAMES[code],
                icon: <LocaleFlag locale={LOCALE_LONG_MAP[code]} />
              }))
            ]}
          />
        </FieldRow>
        <FieldRow
          leading={<SettingsIcon icon={<RiTranslate2 className={iconClass} />} />}
          title={t("settings.presenceLanguage")}
          description={t("settings.presenceLanguageHint")}
          note={restricted ? t("settings.presenceLanguageNote", { perPresence: t("settings.perPresence") }) : undefined}
          controlClassName="w-44"
        >
          <Select
            aria-label={t("settings.presenceLanguage")}
            value={presenceLanguage}
            onChange={(value) => {
              if (value === PER_PRESENCE || isLongLocale(value)) void updateSettings({ presenceLanguage: value });
            }}
            options={presenceLanguageOptions}
          />
        </FieldRow>
      </Group>
    </Section>
  );
};