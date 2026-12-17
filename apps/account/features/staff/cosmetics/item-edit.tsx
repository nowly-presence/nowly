"use client";

import { patchCosmeticItem, replaceCosmeticPackage, savedNotice, type AdminCosmeticItem, type ApiFailure } from "@/features/staff/cosmetics/api";
import { LocaleTexts } from "@/features/staff/cosmetics/locale-texts";
import { readPackageFiles, type PackageReading } from "@/features/staff/cosmetics/package-files";
import type { CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import { Button, Field, FieldLabel, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue, Spinner } from "@nowly/ui";
import { COSMETIC_RARITIES, type CosmeticRarity } from "@nowly/shared/cosmetic-offers";
import { RiFileUploadLine, RiFolderUploadLine } from "@nowly/ui/icons";
import { useTranslations } from "next-intl";
import { useRef, useState, type ChangeEvent } from "react";

export const ItemEdit = ({ item, onSaved }: {
  item: AdminCosmeticItem;
  onSaved: (notice?: string) => void;
}) => {
  const t = useTranslations("staff");
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState<Record<string, string>>(item.name);
  const [description, setDescription] = useState<Record<string, string>>(item.description);
  const [rarity, setRarity] = useState<CosmeticRarity>(item.rarity);
  const [reading, setReading] = useState<PackageReading | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pack: CosmeticPackage | null = reading?.ok ? reading.package : null;
  const mismatch = pack !== null && pack.manifest.id !== item.slug;

  const onFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (files.length) setReading(await readPackageFiles(files));
  };

  const run = async (action: () => Promise<string | undefined>) => {
    setBusy(true);
    setError(null);

    try {
      onSaved(await action());
    } catch (failure) {
      const body = failure as ApiFailure;
      setError(body.issues?.map(({ path, message }) => `${path}: ${message}`).join(" ; ") || body.error || t("error"));
    }

    setBusy(false);
  };

  const saveTexts = () =>
    run(async () => {
      await patchCosmeticItem(item.id, {
        name,
        description,
        rarity,
        legendary: rarity === "legendary"
      });
      return t("cosmetics-saved");
    });
  const savePackage = () => {
    if (!pack || (item.released && !window.confirm(t("cosmetics-update-confirm", { version: item.version + 1 })))) return;

    void run(async () => {
      await patchCosmeticItem(item.id, {
        name,
        description,
        rarity,
        legendary: rarity === "legendary"
      });
      return savedNotice(
        t,
        await replaceCosmeticPackage(item, pack, {
          name,
          description,
          rarity,
          legendary: rarity === "legendary"
        })
      );
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-sm font-medium text-foreground">{t("cosmetics-edit-title")}</h3>
      <LocaleTexts value={name} maxLength={80} label={(language) => t("cosmetics-name-in", { language })} onChange={setName} />
      <LocaleTexts value={description} maxLength={300} label={(language) => t("cosmetics-description-in", { language })} onChange={setDescription} />
      <Field>
        <FieldLabel>{t("cosmetics-rarity")}</FieldLabel>
        <Select
          items={COSMETIC_RARITIES.map((value) => ({
            value,
            label: t(`cosmetics-rarity-${value}`)
          }))}
          value={rarity}
          onValueChange={(next) => next && setRarity(next as CosmeticRarity)}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            <SelectGroup>
              {COSMETIC_RARITIES.map((value) => (
                <SelectItem key={value} value={value}>
                  {t(`cosmetics-rarity-${value}`)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={(event) => void onFiles(event)} />
        <input ref={folderInput} type="file" hidden multiple {...{ webkitdirectory: "" }} onChange={(event) => void onFiles(event)} />
        <Button variant="outline" size="sm" onClick={() => fileInput.current?.click()}>
          <RiFileUploadLine />
          {t("cosmetics-replace-file")}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => folderInput.current?.click()}>
          <RiFolderUploadLine />
          {t("cosmetics-upload-folder")}
        </Button>
        {pack && !mismatch ? <span className="text-xs text-muted-foreground">{t("cosmetics-package-picked", { id: pack.manifest.id })}</span> : null}
      </div>
      {reading && !reading.ok ? (
        <p className="text-sm text-destructive">
          {t(`cosmetics-read-${reading.error.toLowerCase().replace("_", "-")}`)} {reading.detail}
        </p>
      ) : null}
      {mismatch ? <p className="text-sm text-destructive">{t("cosmetics-package-other-id", { id: item.slug })}</p> : null}
      <p className="text-xs text-muted-foreground">
        {item.released
          ? t("cosmetics-edit-released-hint", { version: item.version + 1 })
          : t("cosmetics-edit-in-place", { version: item.version })}
      </p>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {error ? <span className="mr-auto text-xs text-destructive">{error}</span> : null}
        <Button variant="outline" disabled={busy || !name.en} onClick={() => void saveTexts()}>
          {t("cosmetics-edit-save-texts")}
        </Button>
        {pack ? (
          <Button disabled={busy || mismatch || !name.en} onClick={savePackage}>
            {busy ? <Spinner /> : null}
            {item.released ? t("cosmetics-update") : t("cosmetics-edit-save-package", { version: item.version })}
          </Button>
        ) : null}
      </div>
    </div>
  );
};