"use client";

import { fetchCosmeticPackage, replaceCosmeticPackage, savedNotice, type AdminCosmeticItem, type ApiFailure } from "@/features/staff/cosmetics/api";
import { LocaleTexts } from "@/features/staff/cosmetics/locale-texts";
import { COSMETIC_VARIANTS_MAX, cosmeticVariantSchema, type CosmeticVariant } from "@nowly/shared/cosmetic-packages";
import { Button, Field, FieldLabel, Input, Spinner } from "@nowly/ui";
import { RiAddLine, RiDeleteBinLine, RiPencilLine } from "@nowly/ui/icons";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

type Draft = {
  id: string;
  name: Record<string, string>;
  color: string;
  variables: [string, string][];
};

const EMPTY: Draft = {
  id: "",
  name: {},
  color: "#5865f2",
  variables: []
};

export const VariantsPanel = ({ item, onSaved }: {
  item: AdminCosmeticItem;
  onSaved: (notice?: string) => void;
}) => {
  const t = useTranslations("staff");
  const locale = useLocale();
  const variants = item.manifest.variants ?? [];
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const write = async (next: CosmeticVariant[]) => {
    if (item.released && !window.confirm(t("cosmetics-update-confirm", { version: item.version + 1 }))) return;

    setBusy(true);
    setError(null);

    try {
      const pack = await fetchCosmeticPackage(item.id);

      const result = await replaceCosmeticPackage(item, {
        ...pack,
        manifest: {
          ...pack.manifest,
          variants: next
        }
      });
      setDraft(null);
      onSaved(savedNotice(t, result));
    } catch (failure) {
      const body = failure as ApiFailure;
      setError(body.issues?.map(({ path, message }) => `${path}: ${message}`).join(" ; ") || body.error || t("error"));
    }

    setBusy(false);
  };

  const save = () => {
    if (!draft) return;

    const parsed = cosmeticVariantSchema.safeParse({
      id: draft.id,
      name: draft.name,
      color: draft.color,
      variables: Object.fromEntries(draft.variables.filter(([name]) => name))
    });

    if (!parsed.success || !parsed.data.name.en) {
      setError(
        `${t("cosmetics-variant-invalid")} ${
          parsed.success
            ? "name.en"
            : parsed.error.issues
                .slice(0, 2)
                .map(({ path }) => path.join("."))
                .join(", ")
        }`
      );
      return;
    }

    if (variants.some((variant) => variant.id === parsed.data.id && variant.id !== editing)) {
      setError(`${t("cosmetics-variant-invalid")} id`);
      return;
    }

    void write(editing === null ? [...variants, parsed.data] : variants.map((variant) => (variant.id === editing ? parsed.data : variant)));
  };

  const edit = (variant: CosmeticVariant) => {
    setEditing(variant.id);
    setError(null);
    setDraft({
      id: variant.id,
      name: variant.name,
      color: variant.color,
      variables: Object.entries(variant.variables)
    });
  };
  const setVariable = (index: number, row: [string, string] | null) =>
    draft &&
    setDraft({
      ...draft,
      variables: row
        ? draft.variables.map((current, at) => (at === index ? row : current))
        : draft.variables.filter((_, at) => at !== index)
    });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-foreground">{t("cosmetics-variants-title")}</h3>
        {!draft ? (
          <Button
            size="sm"
            variant="outline"
            disabled={variants.length >= COSMETIC_VARIANTS_MAX}
            onClick={() => {
              setEditing(null);
              setError(null);
              setDraft(EMPTY);
            }}
          >
            <RiAddLine />
            {t("cosmetics-variant-add")}
          </Button>
        ) : null}
      </div>
      {variants.length === 0 ? <p className="text-xs text-muted-foreground">{t("cosmetics-variants-empty")}</p> : null}
      <ul className="flex flex-wrap gap-3">
        {variants.map((variant) => (
          <li key={variant.id} className="flex flex-col items-center gap-1.5">
            <span
              className="size-8 rounded-full ring-2 ring-foreground/10"
              style={{ backgroundColor: variant.color }}
              title={variant.name[locale.split("-")[0]] ?? variant.name.en}
            />
            <span className="max-w-20 truncate text-xs text-muted-foreground">{variant.name[locale.split("-")[0]] ?? variant.name.en ?? variant.id}</span>
            <span className="flex">
              <Button size="icon-xs" variant="ghost" aria-label={t("cosmetics-variant-edit")} disabled={busy} onClick={() => edit(variant)}>
                <RiPencilLine />
              </Button>
              <Button
                size="icon-xs"
                variant="ghost"
                aria-label={t("cosmetics-variant-remove")}
                disabled={busy}
                onClick={() =>
                  window.confirm(t("cosmetics-variant-remove-confirm", { id: variant.id })) && void write(variants.filter(({ id }) => id !== variant.id))
                }
              >
                <RiDeleteBinLine />
              </Button>
            </span>
          </li>
        ))}
      </ul>
      {draft ? (
        <div className="flex flex-col gap-4 rounded-[12px] bg-foreground/4 p-4">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_6rem]">
            <Field>
              <FieldLabel>{t("cosmetics-variant-id")}</FieldLabel>
              <Input
                value={draft.id}
                maxLength={32}
                disabled={editing !== null}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    id: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-")
                  })
                }
              />
            </Field>
            <Field>
              <FieldLabel>{t("cosmetics-variant-color")}</FieldLabel>
              <Input
                type="color"
                value={draft.color}
                className="h-9 p-1"
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    color: event.target.value
                  })
                }
              />
            </Field>
          </div>
          <LocaleTexts
            value={draft.name}
            maxLength={60}
            label={(language) => t("cosmetics-variant-name-in", { language })}
            onChange={(name) => setDraft({ ...draft, name })}
          />
          <div className="flex flex-col gap-2">
            <FieldLabel>{t("cosmetics-variant-variables")}</FieldLabel>
            {draft.variables.map(([name, value], index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  value={name}
                  placeholder="--accent"
                  className="font-mono"
                  onChange={(event) =>
                    setVariable(index, [
                      event.target.value.toLowerCase(),
                      value
                    ])
                  }
                />
                <Input
                  type="color"
                  value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"}
                  className="h-9 w-14 shrink-0 p-1"
                  onChange={(event) => setVariable(index, [name, event.target.value])}
                />
                <Input value={value} placeholder="#ff0066" className="font-mono" onChange={(event) => setVariable(index, [name, event.target.value])} />
                <Button size="icon-xs" variant="ghost" aria-label={t("cosmetics-variant-variable-remove")} onClick={() => setVariable(index, null)}>
                  <RiDeleteBinLine />
                </Button>
              </div>
            ))}
            <Button
              size="sm"
              variant="ghost"
              className="self-start"
              onClick={() =>
                setDraft({
                  ...draft,
                  variables: [
                    ...draft.variables,
                    ["--", "#ffffff"]
                  ]
                })
              }
            >
              <RiAddLine />
              {t("cosmetics-variant-variable-add")}
            </Button>
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" disabled={busy} onClick={() => setDraft(null)}>
              {t("cosmetics-cancel")}
            </Button>
            <Button disabled={busy} onClick={save}>
              {busy ? <Spinner /> : null}
              {t("cosmetics-variant-save")}
            </Button>
          </div>
        </div>
      ) : null}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
};