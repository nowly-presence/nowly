import type { ReactNode } from "react";
import { RiExternalLinkLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { docsUrl, openUrl } from "@/shared/browser-links";
import { DISCORD_APP_DOCS_PATH } from "@/shared/constants";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Field } from "@/ui/field";
import { Input } from "@/ui/input";

export const DiscordAppField = ({ value, onChange, error, recommended = false }: {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  error?: ReactNode;
  recommended?: boolean;
}) => {
  const { t, locale } = useI18n();

  return (
    <Field
      label={t("discordApp.label")}
      hint={t("discordApp.hint")}
      action={recommended ? <Badge tone="primary">{t("discordApp.recommended")}</Badge> : undefined}
    >
      <Input
        value={value ?? ""}
        inputMode="numeric"
        spellCheck={false}
        maxLength={20}
        placeholder={t("discordApp.placeholder")}
        aria-label={t("discordApp.label")}
        onChange={(event) => onChange(event.target.value.trim() || undefined)}
      />
      {error}
      <Button
        variant="link"
        className="self-start"
        icon={<RiExternalLinkLine className="size-3.5" />}
        onClick={() => openUrl(docsUrl(DISCORD_APP_DOCS_PATH, locale))}
      >
        {t("discordApp.docs")}
      </Button>
    </Field>
  );
};