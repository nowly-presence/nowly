"use client";

import { fetchCosmeticPackage, replaceCosmeticPackage, savedNotice, type AdminCosmeticItem, type ApiFailure } from "@/features/staff/cosmetics/api";
import { dataUrl, IMAGE_TYPES } from "@/features/staff/cosmetics/package-files";
import { COSMETIC_VARIANTS_MAX, cosmeticVariantSchema, type CosmeticPackage, type CosmeticVariant } from "@nowly/shared/cosmetic-packages";
import { Button, Field, FieldLabel, Input, Spinner } from "@nowly/ui";
import { RiAddLine, RiDeleteBinLine, RiPencilLine } from "@nowly/ui/icons";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

type Draft = {
  id: string;
  name: string;
  color: string;
  variables: Record<string, string>;
  files: Record<string, string>;
};

const EMPTY: Draft = {
  id: "",
  name: "",
  color: "#5865f2",
  variables: {},
  files: {}
};

const HEX = /^#[0-9a-f]{6}$/i;
const ID_MAX = 32;

const slugOf = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, ID_MAX);

const replaceable = (pack: CosmeticPackage) =>
  Object.keys(pack.files).filter((path) => path.startsWith("models/") || (path.startsWith("assets/") && IMAGE_TYPES[path.split(".").pop() ?? ""]));

const FileSlot = ({ path, replaced, disabled, onPick, onReset }: {
  path: string;
  replaced: boolean;
  disabled: boolean;
  onPick: (file: File) => void;
  onReset: () => void;
}) => {
  const t = useTranslations("staff");
  const isModel = path.startsWith("models/");

  return (
    <div className="flex items-center gap-2">
      <span className="min-w-0 flex-1 truncate font-mono text-xs text-foreground">{path}</span>
      {replaced ? <span className="text-xs text-muted-foreground">{t("cosmetics-variant-replaced")}</span> : null}
      <label className="inline-flex">
        <input
          type="file"
          className="sr-only"
          accept={isModel ? ".json,.bbmodel" : "image/png,image/jpeg,image/webp"}
          disabled={disabled}
          onChange={(event) => {
            const file = event.target.files?.[0];

            if (file) onPick(file);

            event.target.value = "";
          }}
        />
        <span className="inline-flex h-8 cursor-pointer items-center rounded-md border border-border px-3 text-xs font-medium hover:bg-foreground/4">
          {t("cosmetics-variant-replace")}
        </span>
      </label>
      {replaced ? (
        <Button size="icon-xs" variant="ghost" aria-label={t("cosmetics-variant-reset")} disabled={disabled} onClick={onReset}>
          <RiDeleteBinLine />
        </Button>
      ) : null}
    </div>
  );
};

export const VariantsPanel = ({ item, onSaved }: {
  item: AdminCosmeticItem;
  onSaved: (notice?: string) => void;
}) => {
  const t = useTranslations("staff");
  const locale = useLocale();
  const variants = item.manifest.variants ?? [];
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pack, setPack] = useState<CosmeticPackage | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = async (next: Draft, id: string | null) => {
    setEditing(id);
    setError(null);
    setDraft(next);
    setBusy(true);

    try {
      setPack(await fetchCosmeticPackage(item.id));
    } catch (failure) {
      setError((failure as ApiFailure).error || t("error"));
      setDraft(null);
    }

    setBusy(false);
  };

  const write = async (next: CosmeticVariant[]) => {
    if (item.released && !window.confirm(t("cosmetics-update-confirm", { version: item.version + 1 }))) return;

    setBusy(true);
    setError(null);

    try {
      const current = pack ?? (await fetchCosmeticPackage(item.id));

      const result = await replaceCosmeticPackage(item, {
        ...current,
        manifest: {
          ...current.manifest,
          variants: next
        }
      });
      setDraft(null);
      setPack(null);
      onSaved(savedNotice(t, result));
    } catch (failure) {
      const body = failure as ApiFailure;
      setError(body.issues?.map(({ path, message }) => `${path}: ${message}`).join(" ; ") || body.error || t("error"));
    }

    setBusy(false);
  };

  const save = () => {
    if (!draft) return;

    const existing = variants.find(({ id }) => id === editing);
    const id = editing ?? (slugOf(draft.name) || "variant");
    const unique = editing ?? (variants.some((variant) => variant.id === id) ? `${id.slice(0, ID_MAX - 3)}-${variants.length + 1}` : id);

    const parsed = cosmeticVariantSchema.safeParse({
      id: unique,
      name: {
        ...existing?.name,
        en: draft.name.trim()
      },
      color: draft.color,
      variables: draft.variables,
      ...(Object.keys(draft.files).length > 0 ? { files: draft.files } : {})
    });

    if (!parsed.success || !parsed.data.name.en) {
      setError(
        `${t("cosmetics-variant-invalid")} ${
          parsed.success
            ? "name"
            : parsed.error.issues
                .slice(0, 2)
                .map(({ path }) => path.join("."))
                .join(", ")
        }`
      );
      return;
    }

    void write(editing === null ? [...variants, parsed.data] : variants.map((variant) => (variant.id === editing ? parsed.data : variant)));
  };

  const edit = (variant: CosmeticVariant) =>
    open(
      {
        id: variant.id,
        name: variant.name.en ?? "",
        color: variant.color,
        variables: variant.variables,
        files: variant.files ?? {}
      },
      variant.id
    );

  const pick = async (path: string, file: File) => {
    if (!draft) return;

    const type = IMAGE_TYPES[file.name.split(".").pop()?.toLowerCase() ?? ""];
    const content = path.startsWith("models/") ? await file.text() : type ? await dataUrl(file, type) : null;

    if (content === null) {
      setError(t("cosmetics-variant-file-type"));
      return;
    }

    setError(null);
    setDraft({
      ...draft,
      files: {
        ...draft.files,
        [path]: content
      }
    });
  };

  const declared = pack?.manifest.variables ?? [];
  const names = [...new Set([...declared, ...Object.keys(draft?.variables ?? {})])];
  const slots = pack ? replaceable(pack) : [];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-foreground">{t("cosmetics-variants-title")}</h3>
        {!draft ? (
          <Button size="sm" variant="outline" disabled={busy || variants.length >= COSMETIC_VARIANTS_MAX} onClick={() => void open(EMPTY, null)}>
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
              <Button size="icon-xs" variant="ghost" aria-label={t("cosmetics-variant-edit")} disabled={busy} onClick={() => void edit(variant)}>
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
        <div className="flex flex-col gap-5 rounded-[12px] bg-foreground/4 p-4">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_6rem]">
            <Field>
              <FieldLabel>{t("cosmetics-variant-name")}</FieldLabel>
              <Input
                value={draft.name}
                maxLength={60}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    name: event.target.value
                  })
                }
              />
              <p className="text-xs text-muted-foreground">{t("cosmetics-variant-auto-translate")}</p>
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
          {!pack ? <Spinner /> : null}
          {pack && names.length > 0 ? (
            <div className="flex flex-col gap-2">
              <FieldLabel>{t("cosmetics-variant-colors")}</FieldLabel>
              {names.map((name) => {
                const value = draft.variables[name] ?? "";

                return (
                  <div key={name} className="flex items-center gap-2">
                    <span className="w-40 shrink-0 truncate font-mono text-xs text-muted-foreground">{name}</span>
                    <Input
                      type="color"
                      value={HEX.test(value) ? value : "#000000"}
                      className="h-9 w-14 shrink-0 p-1"
                      onChange={(event) =>
                        setDraft({
                          ...draft,
                          variables: {
                            ...draft.variables,
                            [name]: event.target.value
                          }
                        })
                      }
                    />
                    <Input
                      value={value}
                      placeholder="#ff0066"
                      className="font-mono"
                      onChange={(event) => {
                        const rest = Object.fromEntries(Object.entries(draft.variables).filter(([key]) => key !== name));
                        setDraft({
                          ...draft,
                          variables: event.target.value ? { ...rest, [name]: event.target.value } : rest
                        });
                      }}
                    />
                  </div>
                );
              })}
            </div>
          ) : null}
          {pack && slots.length > 0 ? (
            <div className="flex flex-col gap-2">
              <FieldLabel>{t("cosmetics-variant-files")}</FieldLabel>
              {slots.map((path) => (
                <FileSlot
                  key={path}
                  path={path}
                  replaced={path in draft.files}
                  disabled={busy}
                  onPick={(file) => void pick(path, file)}
                  onReset={() => {
                    const rest = Object.fromEntries(Object.entries(draft.files).filter(([key]) => key !== path));
                    setDraft({
                      ...draft,
                      files: rest
                    });
                  }}
                />
              ))}
            </div>
          ) : null}
          {pack && names.length === 0 && slots.length === 0 ? <p className="text-xs text-muted-foreground">{t("cosmetics-variant-nothing")}</p> : null}
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                setDraft(null);
                setPack(null);
              }}
            >
              {t("cosmetics-cancel")}
            </Button>
            <Button disabled={busy || !pack} onClick={save}>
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