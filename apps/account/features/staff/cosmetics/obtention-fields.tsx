"use client";

import type { OfferInput } from "@/features/staff/cosmetics/api";
import type { OfferCondition, OfferKind } from "@nowly/shared/cosmetic-offers";
import { Checkbox, Field, FieldDescription, FieldLabel, Input } from "@nowly/ui";
import { RiCursorLine, RiGift2Line, RiSnowflakeLine } from "@nowly/ui/icons";
import { cn } from "@nowly/ui/utils";
import { useTranslations } from "next-intl";

export type Obtention = Pick<OfferInput, "key" | "kind" | "opensOn" | "closesOn" | "timeZone" | "conditions" | "title">;

const KIND_ICONS = {
  gift: RiGift2Line,
  button: RiCursorLine,
  decor: RiSnowflakeLine
} as const;

export const cleanKey = (value: string) => value.toLowerCase().replace(/[^a-z0-9-]/g, "-");

export const ChoiceCards = <T extends string>({ value, options, onChange, columns = 3 }: {
  value: T | null;
  options: {
    value: T;
    label: string;
    description: string;
    icon: React.ComponentType<{
      className?: string;
    }>;
  }[];
  onChange: (value: T) => void;
  columns?: 2 | 3;
}) => (
  <div role="radiogroup" className={cn("grid gap-2.5", columns === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
    {options.map(({ value: option, label, description, icon: Icon }) => (
      <button
        key={option}
        type="button"
        role="radio"
        aria-checked={value === option}
        onClick={() => onChange(option)}
        className={cn(
          "flex flex-col items-start gap-1.5 rounded-[12px] p-3 text-left ring-1 transition-colors",
          value === option ? "bg-primary/10 ring-primary" : "ring-foreground/10 hover:bg-foreground/4"
        )}
      >
        <Icon className="size-5 text-foreground" />
        <span className="text-sm font-medium text-foreground">{label}</span>
        <span className="text-xs text-muted-foreground">{description}</span>
      </button>
    ))}
  </div>
);

export const ObtentionFields = ({ value, onChange, lockedKey = false, decor = false }: {
  value: Obtention;
  onChange: (patch: Partial<Obtention>) => void;
  lockedKey?: boolean;
  decor?: boolean;
}) => {
  const t = useTranslations("staff");
  const signedIn = value.conditions.some(({ type }) => type === "signedIn");
  const toggleSignedIn = (on: boolean) =>
    onChange({
      conditions: [...value.conditions.filter(({ type }) => type !== "signedIn"), ...(on ? [{ type: "signedIn" } satisfies OfferCondition] : [])]
    });
  const kinds: OfferKind[] = decor ? ["decor"] : ["gift", "button"];

  return (
    <div className="flex flex-col gap-5">
      {!decor ? (
        <ChoiceCards
          columns={2}
          value={value.kind}
          onChange={(kind) => onChange({ kind })}
          options={kinds.map((kind) => ({
            value: kind,
            label: t(`cosmetics-kind-${kind}`),
            description: t(`cosmetics-kind-${kind}-hint`),
            icon: KIND_ICONS[kind]
          }))}
        />
      ) : (
        <p className="text-sm text-muted-foreground">{t("cosmetics-kind-decor-hint")}</p>
      )}
      <Field>
        <FieldLabel>{t("cosmetics-field-key")}</FieldLabel>
        <Input value={value.key} disabled={lockedKey} maxLength={64} onChange={(event) => onChange({ key: cleanKey(event.target.value) })} />
        <FieldDescription>{t(value.kind === "button" ? "cosmetics-key-button-hint" : "cosmetics-key-hint")}</FieldDescription>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel>{t("cosmetics-field-opens")}</FieldLabel>
          <Input type="date" value={value.opensOn} onChange={(event) => onChange({ opensOn: event.target.value })} />
        </Field>
        <Field>
          <FieldLabel>{t("cosmetics-field-closes")}</FieldLabel>
          <Input
            type="date"
            value={value.closesOn ?? ""}
            disabled={value.closesOn === null}
            onChange={(event) => onChange({ closesOn: event.target.value || value.opensOn })}
          />
          <label className="mt-1 flex items-center gap-2 text-xs">
            <Checkbox checked={value.closesOn === null} onCheckedChange={(on) => onChange({ closesOn: on === true ? null : value.opensOn })} />
            {t("cosmetics-no-end")}
          </label>
        </Field>
      </div>
      {value.kind === "gift" ? (
        <Field>
          <FieldLabel>{t("cosmetics-field-title")}</FieldLabel>
          <Input
            value={value.title.en ?? ""}
            maxLength={120}
            placeholder={t("cosmetics-placeholder-title")}
            onChange={(event) => onChange({ title: event.target.value ? { ...value.title, en: event.target.value } : {} })}
          />
        </Field>
      ) : null}
      {!decor ? (
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={signedIn} onCheckedChange={(on) => toggleSignedIn(on === true)} />
          {t("cosmetics-condition-signed-in")}
        </label>
      ) : null}
      <p className="text-xs text-muted-foreground">
        {value.timeZone === "local"
          ? t("cosmetics-clock-local")
          : t("cosmetics-clock-hint", { zone: value.timeZone })}
      </p>
    </div>
  );
};