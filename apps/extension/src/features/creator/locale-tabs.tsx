import { createContext, useContext, useState, type ReactNode } from "react";
import { useI18n } from "@/hooks/i18n-provider";
import { longLocaleName, type LongLocale } from "@/shared/locales";
import { Select } from "@/ui/select";
import { LocaleFlag } from "@/ui/locale-flag";

const EDIT_SCOPE = "all";

type EditLocales = Record<string, LongLocale>;

const EditLocaleContext = createContext<[EditLocales, (update: (current: EditLocales) => EditLocales) => void]>([
  {},
  () => undefined
]);

export const EditLocaleProvider = ({ children }: {
  children: ReactNode;
}) => {
  const state = useState<EditLocales>({});
  return (
    <EditLocaleContext.Provider value={state}>
      {children}
    </EditLocaleContext.Provider>
  );
};

export const useEditLocale = (locales: LongLocale[], base: LongLocale) => {
  const [values, setValues] = useContext(EditLocaleContext);
  const value = values[EDIT_SCOPE];
  const setLocale = (locale: LongLocale) =>
    setValues((current) => ({
      ...current,
      [EDIT_SCOPE]: locale
    }));
  return [value && locales.includes(value) ? value : base, setLocale] as const;
};

type CreatorLocaleTabsProps = {
  locales: LongLocale[];
  value: LongLocale;
  base: LongLocale;
  onChange: (locale: LongLocale) => void;
  incomplete?: ReadonlySet<LongLocale>;
};

export const CreatorLocaleSelect = ({ locales, value, onChange, incomplete, addon = false }: Omit<CreatorLocaleTabsProps, "base"> & {
  addon?: boolean;
}) => {
  const { t } = useI18n();

  if (locales.length < 2) return null;

  return (
    <Select
      bare={addon}
      iconOnly={addon}
      className={addon ? undefined : "w-44"}
      aria-label={t("creator.language.locales")}
      value={value}
      onChange={(locale) => {
        const next = locales.find((entry) => entry === locale);

        if (next) onChange(next);
      }}
      options={locales.map((locale) => ({
        value: locale,
        label: longLocaleName(locale),
        icon: <LocaleFlag locale={locale} className="size-3.5" />,
        invalid: incomplete?.has(locale) ? t("creator.texts.incomplete") : undefined
      }))}
    />
  );
};

export const CreatorLocaleTabs = ({ locales, value, base, onChange, incomplete }: CreatorLocaleTabsProps) => {
  const { t } = useI18n();

  if (locales.length < 2) return null;

  return (
    <div className="flex flex-col gap-2">
      <CreatorLocaleSelect locales={locales} value={value} onChange={onChange} incomplete={incomplete} />
      {value !== base && (
        <p className="text-label-md text-muted">
          {t("creator.texts.translating", {
            language: longLocaleName(value),
            base: longLocaleName(base)
          })}
        </p>
      )}
    </div>
  );
};