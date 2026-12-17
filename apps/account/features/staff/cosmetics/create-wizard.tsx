"use client";

import { saveOffers, uploadCosmeticItem, type ApiFailure } from "@/features/staff/cosmetics/api";
import { ChoiceCards, ObtentionFields, type Obtention } from "@/features/staff/cosmetics/obtention-fields";
import { readPackageFiles, type PackageReading } from "@/features/staff/cosmetics/package-files";
import { COSMETIC_RARITIES, DEFAULT_OFFER_TIME_ZONE, localDay, type CosmeticRarity } from "@nowly/shared/cosmetic-offers";
import type { CosmeticPackage } from "@nowly/shared/cosmetic-packages";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Field, FieldLabel, Input, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue, Spinner } from "@nowly/ui";
import { RiFileUploadLine, RiFolderUploadLine, RiGhostLine, RiMagicLine, RiPaletteLine, RiSnowflakeLine, RiSparklingLine } from "@nowly/ui/icons";
import { cn } from "@nowly/ui/utils";
import { useTranslations } from "next-intl";
import { useRef, useState, type ChangeEvent } from "react";

export const COSMETIC_TYPES = ["theme", "companion", "ambience", "style", "decor"] as const;

export type CosmeticType = (typeof COSMETIC_TYPES)[number];

const TYPE_ICONS = {
  theme: RiPaletteLine,
  companion: RiGhostLine,
  ambience: RiSparklingLine,
  style: RiMagicLine,
  decor: RiSnowflakeLine
} as const;
const STEPS = ["type", "file", "obtention"] as const;

type Step = (typeof STEPS)[number];

const typeOf = (pack: CosmeticPackage): CosmeticType | null => {
  if (pack.manifest.type === "decor") return "decor";

  return COSMETIC_TYPES.find((type) => type === pack.manifest.slot) ?? null;
};

export const CreateWizard = ({ onClose, onCreated }: {
  onClose: () => void;
  onCreated: () => void;
}) => {
  const t = useTranslations("staff");
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const today = localDay(new Date());
  const [step, setStep] = useState<Step>("type");
  const [type, setType] = useState<CosmeticType | null>(null);
  const [reading, setReading] = useState<PackageReading | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [rarity, setRarity] = useState<CosmeticRarity>("common");
  const [obtention, setObtention] = useState<Obtention>({
    key: "",
    kind: "gift",
    opensOn: today,
    closesOn: today,
    timeZone: DEFAULT_OFFER_TIME_ZONE,
    conditions: [],
    title: {}
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pack = reading?.ok ? reading.package : null;
  const mismatch = pack !== null && type !== null && typeOf(pack) !== type;
  const preview = pack?.files["preview.png"];

  const onFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (!files.length) return;

    const next = await readPackageFiles(files);
    setReading(next);

    if (next.ok) setObtention((current) => ({
      ...current,
      key: current.key || `${next.package.manifest.id}-${today.slice(0, 4)}`,
      kind: type === "decor" ? "decor" : current.kind
    }));
  };

  const finish = async (status: "draft" | "published") => {
    if (!pack) return;

    if (status === "published" && !window.confirm(t("cosmetics-publish-confirm", { count: 1 }))) return;

    setBusy(true);
    setError(null);

    try {
      const item = await uploadCosmeticItem({
        package: pack,
        name: name.trim(),
        description: description.trim(),
        legendary: rarity === "legendary",
        rarity,
        translate: true
      });
      await saveOffers([
        {
          ...obtention,
          kind: type === "decor" ? "decor" : obtention.kind,
          itemId: item.id,
          status,
          note: ""
        }
      ]);
      onCreated();
      onClose();
    } catch (failure) {
      const body = failure as ApiFailure;
      setError(body.issues?.map(({ path, message }) => `${path}: ${message}`).join(" ; ") || body.error || t("error"));
      setBusy(false);
    }
  };

  const index = STEPS.indexOf(step);
  const canContinue = step === "type" ? type !== null : step === "file" ? pack !== null && !mismatch && name.trim() !== "" : true;
  const reversed = obtention.closesOn !== null && obtention.closesOn < obtention.opensOn;

  return (
    <Dialog open onOpenChange={(open) => (!open && !busy ? onClose() : undefined)}>
      <DialogContent className="max-h-[90vh] gap-5 overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("cosmetics-create-title")}</DialogTitle>
          <DialogDescription>{t(`cosmetics-step-${step}-hint`)}</DialogDescription>
        </DialogHeader>
        <ol className="flex gap-2">
          {STEPS.map((value, position) => (
            <li
              key={value}
              className={cn(
                "flex flex-1 items-center gap-2 rounded-full px-3 py-1.5 text-xs",
                position <= index ? "bg-primary/10 text-foreground" : "bg-foreground/5 text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded-full text-[11px]",
                  position <= index ? "bg-primary text-primary-foreground" : "bg-foreground/10"
                )}
              >
                {position + 1}
              </span>
              {t(`cosmetics-step-${value}`)}
            </li>
          ))}
        </ol>
        {step === "type" ? (
          <ChoiceCards
            value={type}
            onChange={setType}
            options={COSMETIC_TYPES.map((value) => ({
              value,
              label: t(`cosmetics-type-${value}`),
              description: t(`cosmetics-type-${value}-hint`),
              icon: TYPE_ICONS[value]
            }))}
          />
        ) : null}
        {step === "file" ? (
          <div className="grid gap-5 sm:grid-cols-[11rem_minmax(0,1fr)]">
            {preview ? (
              <img alt="" src={preview} className="aspect-[5/9] w-full rounded-[12px] object-cover object-top ring-1 ring-foreground/10" />
            ) : (
              <p className="flex aspect-[5/9] items-center rounded-[12px] bg-foreground/5 p-4 text-center text-xs text-muted-foreground">
                {pack ? t("cosmetics-no-preview") : t("cosmetics-preview-waiting")}
              </p>
            )}
            <div className="flex flex-col gap-4">
              <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={(event) => void onFiles(event)} />
              <input ref={folderInput} type="file" hidden multiple {...{ webkitdirectory: "" }} onChange={(event) => void onFiles(event)} />
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => fileInput.current?.click()}>
                  <RiFileUploadLine />
                  {t("cosmetics-upload-file")}
                </Button>
                <Button variant="ghost" onClick={() => folderInput.current?.click()}>
                  <RiFolderUploadLine />
                  {t("cosmetics-upload-folder")}
                </Button>
              </div>
              {reading && !reading.ok ? (
                <p className="text-sm text-destructive">
                  {t(`cosmetics-read-${reading.error.toLowerCase().replace("_", "-")}`)} {reading.detail}
                </p>
              ) : null}
              {mismatch && pack ? (
                <p className="text-sm text-destructive">{t("cosmetics-type-mismatch", { type: t(`cosmetics-type-${typeOf(pack) ?? "style"}`) })}</p>
              ) : null}
              {pack && !mismatch ? <p className="text-xs text-muted-foreground">{pack.manifest.id}</p> : null}
              <Field>
                <FieldLabel>{t("cosmetics-field-name")}</FieldLabel>
                <Input value={name} maxLength={80} placeholder={t("cosmetics-placeholder-name")} onChange={(event) => setName(event.target.value)} />
              </Field>
              <Field>
                <FieldLabel>{t("cosmetics-field-description")}</FieldLabel>
                <Input
                  value={description}
                  maxLength={300}
                  placeholder={t("cosmetics-placeholder-description")}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </Field>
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
              <p className="text-xs text-muted-foreground">{t("cosmetics-translate-hint")}</p>
            </div>
          </div>
        ) : null}
        {step === "obtention" ? (
          <ObtentionFields value={obtention} decor={type === "decor"} onChange={(patch) => setObtention({ ...obtention, ...patch })} />
        ) : null}
        <DialogFooter>
          {error || (step === "obtention" && reversed) ? (
            <span className="mr-auto self-center text-xs text-destructive">{error ?? t("cosmetics-dates-reversed")}</span>
          ) : null}
          {index > 0 ? (
            <Button variant="outline" disabled={busy} onClick={() => setStep(STEPS[index - 1])}>
              {t("cosmetics-back")}
            </Button>
          ) : (
            <Button variant="outline" onClick={onClose}>
              {t("cosmetics-cancel")}
            </Button>
          )}
          {step !== "obtention" ? (
            <Button disabled={!canContinue} onClick={() => setStep(STEPS[index + 1])}>
              {t("cosmetics-next")}
            </Button>
          ) : (
            <>
              <Button variant="outline" disabled={busy || !obtention.key || reversed} onClick={() => void finish("draft")}>
                {t("cosmetics-save-draft")}
              </Button>
              <Button disabled={busy || !obtention.key || reversed} onClick={() => void finish("published")}>
                {busy ? <Spinner /> : null}
                {t("cosmetics-publish")}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};