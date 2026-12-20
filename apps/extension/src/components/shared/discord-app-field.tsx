import type { ReactNode } from "react";
import { RiExternalLinkLine } from "@remixicon/react";
import { useI18n } from "@/hooks/i18n-provider";
import { docsUrl, openUrl } from "@/shared/browser-links";
import { DISCORD_APP_DOCS_PATH } from "@/shared/constants";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Field } from "@/ui/field";
import { Frame } from "@/ui/frame";
import { Input } from "@/ui/input";

export const DiscordAppField = ({ value, onChange, error, recommended = false, framed = false }: {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  error?: ReactNode;
  recommended?: boolean;
  framed?: boolean;
}) => {
  const { t, locale } = useI18n();

  const badge = recommended ? <Badge tone="primary">{t("discordApp.recommended")}</Badge> : undefined;
  const docs = (
    <Button
      variant="link"
      className={framed ? "ml-auto" : "self-start"}
      icon={<RiExternalLinkLine className="size-3.5" />}
      onClick={() => openUrl(docsUrl(DISCORD_APP_DOCS_PATH, locale))}
    >
      {t("discordApp.docs")}
    </Button>
  );
  const input = (
    <Input
      value={value ?? ""}
      inputMode="numeric"
      spellCheck={false}
      maxLength={20}
      placeholder={t("discordApp.placeholder")}
      onChange={(event) => onChange(event.target.value.trim() || undefined)}
    />
  );

  if (framed) {
    return (
      <Frame title={t("discordApp.section")} description={t("discordApp.frameHint")} badge={badge} footer={docs}>
        <Field label={t("discordApp.field")} hint={t("discordApp.hint")} invalid={Boolean(error)}>
          {input}
          {error}
        </Field>
      </Frame>
    );
  }

  return (
    <Field label={t("discordApp.label")} hint={t("discordApp.hint")} action={badge}>
      {input}
      {error}
      {docs}
    </Field>
  );
};