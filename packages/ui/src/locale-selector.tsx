"use client";

import { LocaleFlag } from "./locale-flag";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "./select";
import { SUPPORTED_LOCALES, type LocaleString } from "@nowly/locales";
import { usePathname, useRouter } from "@nowly/locales/navigation";
import { cn } from "./utils";
import { useLocale, useTranslations } from "next-intl";

const localeLabelKey: Record<LocaleString, string> = {
  "en-US": "english",
  "fr-FR": "french",
  "es-ES": "spanish",
  "de-DE": "german",
  "pt-BR": "portuguese",
  "pl-PL": "polish",
  "ja-JP": "japanese",
  "ko-KR": "korean",
  "tr-TR": "turkish",
  "ms-MY": "malay",
  "el-GR": "greek"
};

export const LocaleSelector = ({ compact = false, className }: {
  compact?: boolean;
  className?: string;
}) => {
  const locale = useLocale() as LocaleString;
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("footer");

  const items = SUPPORTED_LOCALES.map((code) => ({
    value: code,
    label: t(localeLabelKey[code])
  }));

  return (
    <Select
      items={items}
      value={locale}
      onValueChange={(value) => {
        if (!value) {
          return;
        }

        router.replace(pathname, { locale: value as LocaleString });
      }}
    >
      <SelectTrigger
        className={cn(
          "min-w-[148px]",
          compact &&
            "size-11 min-w-0 justify-center gap-0 border-border bg-background p-0 shadow-lg hover:bg-muted data-[size=default]:h-11 sm:size-12 sm:data-[size=default]:h-12 dark:bg-background dark:hover:bg-muted [&>svg:last-child]:hidden",
          className
        )}
        aria-label={t("language-label")}
      >
        {compact ? (
          <LocaleFlag locale={locale} />
        ) : (
          <span className="flex min-w-0 flex-1 items-center gap-2">
            <LocaleFlag locale={locale} />
            <SelectValue />
          </span>
        )}
      </SelectTrigger>
      <SelectContent side={compact ? "left" : "bottom"} align={compact ? "end" : "start"} alignItemWithTrigger={false} sideOffset={compact ? 8 : 4}>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              <LocaleFlag locale={item.value} />
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
};