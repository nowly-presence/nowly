"use client";

import { ANNOUNCEMENT_LOCALES } from "@nowly/shared/announcements";
import { Field, FieldLabel, Input } from "@nowly/ui";
import { useLocale, useTranslations } from "next-intl";

const languageName = (code: string, locale: string) => new Intl.DisplayNames([locale], { type: "language" }).of(code) ?? code;

// One input per language: English is always shown, the others sit in a fold.
export const LocaleTexts = ({ value, onChange, label, maxLength }: {
  value: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  label: (language: string) => string;
  maxLength: number;
}) => {
  const locale = useLocale();
  const t = useTranslations("staff");
  const set = (code: string, text: string) => {
    const rest = Object.fromEntries(Object.entries(value).filter(([key]) => key !== code));
    onChange(text ? { ...rest, [code]: text } : rest);
  };
  const field = (code: string) => (
    <Field key={code}>
      <FieldLabel>{label(languageName(code, locale))}</FieldLabel>
      <Input value={value[code] ?? ""} maxLength={maxLength} onChange={(event) => set(code, event.target.value)} />
    </Field>
  );

  return (
    <div className="flex flex-col gap-3">
      {field("en")}
      <details className="flex flex-col gap-3 text-sm">
        <summary className="cursor-pointer text-xs text-muted-foreground">{t("cosmetics-other-languages")}</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">{ANNOUNCEMENT_LOCALES.filter((code) => code !== "en").map(field)}</div>
      </details>
    </div>
  );
};