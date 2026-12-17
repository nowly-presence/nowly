import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import en from "@messages/en.json";
import { isLocale, LOCALE_PREFERENCE_KEY, resolveLocale, type Locale, type LocalePreference } from "@/shared/locales";

export type MessageKey = keyof typeof en;

type Dictionary = Record<MessageKey, string>;

const loaders: Record<
  Exclude<Locale, "en">,
  () => Promise<{
    default: Dictionary;
  }>
> = {
  fr: () => import("@messages/fr.json"),
  es: () => import("@messages/es.json"),
  de: () => import("@messages/de.json"),
  "pt-BR": () => import("@messages/pt-BR.json"),
  pl: () => import("@messages/pl.json"),
  ja: () => import("@messages/ja.json"),
  ko: () => import("@messages/ko.json"),
  tr: () => import("@messages/tr.json"),
  ms: () => import("@messages/ms.json"),
  el: () => import("@messages/el.json")
};

export type Translate = (key: MessageKey, params?: Record<string, string | number>) => string;

type I18nValue = {
  locale: Locale;
  preference: LocalePreference;
  setPreference: (preference: LocalePreference) => void;
  t: Translate;
};

const I18nContext = createContext<I18nValue | null>(null);

export const I18nProvider = ({ children }: {
  children: ReactNode;
}) => {
  const [preference, setPreferenceState] = useState<LocalePreference>("browser");

  useEffect(() => {
    void chrome.storage.local.get(LOCALE_PREFERENCE_KEY).then((result) => {
      const value = result[LOCALE_PREFERENCE_KEY];
      setPreferenceState(isLocale(value) ? value : "browser");
    });
  }, []);

  const locale = resolveLocale(preference);
  const [loaded, setLoaded] = useState<{
    locale: Locale;
    dictionary: Dictionary;
  }>({
    locale: "en",
    dictionary: en
  });

  useEffect(() => {
    if (locale === "en") {
      setLoaded({
        locale,
        dictionary: en
      });
      return;
    }

    let cancelled = false;
    void loaders[locale]().then((module) => {
      if (!cancelled) setLoaded({
        locale,
        dictionary: module.default
      });
    });

    return () => {
      cancelled = true;
    };
  }, [locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setPreference = useCallback((next: LocalePreference) => {
    setPreferenceState(next);
    void chrome.storage.local.set({ [LOCALE_PREFERENCE_KEY]: next });
  }, []);

  const t = useCallback<Translate>((key, params) => {
    let value = loaded.dictionary[key] ?? en[key] ?? key;
    if (params) for (const [name, replacement] of Object.entries(params)) value = value.replaceAll(`{${name}}`, String(replacement));
    return value;
  }, [loaded]);

  const value = useMemo(() => ({ locale, preference, setPreference, t }), [locale, preference, setPreference, t]);
  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = (): I18nValue => {
  const value = useContext(I18nContext);

  if (!value) throw new Error("useI18n must be used inside <I18nProvider>");

  return value;
};