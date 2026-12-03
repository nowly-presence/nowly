"use client";

import { deleteOffer, saveOffers, type AdminCosmeticItem, type AdminOffer, type ApiFailure } from "@/features/staff/cosmetics/api";
import { CosmeticImage, StatusBadge, textIn } from "@/features/staff/cosmetics/cosmetic-row";
import { ItemEdit } from "@/features/staff/cosmetics/item-edit";
import { VariantsPanel } from "@/features/staff/cosmetics/variants-panel";
import { ObtentionFields, type Obtention } from "@/features/staff/cosmetics/obtention-fields";
import { DEFAULT_OFFER_TIME_ZONE, localDay, type ItemStatus } from "@nowly/shared/cosmetic-offers";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Field, FieldLabel, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue, Spinner } from "@nowly/ui";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

export const CosmeticSheet = ({ item, items, status, offer, onClose, onSaved }: {
  item: AdminCosmeticItem;
  items: AdminCosmeticItem[];
  status: ItemStatus;
  offer: AdminOffer | undefined;
  onClose: () => void;
  onSaved: (notice?: string) => void;
}) => {
  const t = useTranslations("staff");
  const locale = useLocale();
  const today = localDay(new Date());
  const decor = item.type === "decor";
  const [obtention, setObtention] = useState<Obtention>(
    offer ?? {
      key: `${item.slug}-${today.slice(0, 4)}`,
      kind: decor ? "decor" : "gift",
      opensOn: today,
      closesOn: today,
      timeZone: DEFAULT_OFFER_TIME_ZONE,
      conditions: [],
      title: {}
    }
  );
  const [offerItemId, setOfferItemId] = useState(item.id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reversed = obtention.closesOn !== null && obtention.closesOn < obtention.opensOn;
  const swappable = items.filter((other) => other.id === item.id || (other.retiredAt === null && other.type === item.type && other.slot === item.slot));

  const published = offer?.status === "published";

  const act = async (action: () => Promise<unknown>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;

    setBusy(true);
    setError(null);

    try {
      await action();
      onSaved();
      onClose();
    } catch (failure) {
      const body = failure as ApiFailure;
      setError(
        body.error === "HAS_CLAIMS"
          ? t("cosmetics-has-claims")
          : body.issues?.map(({ path, message }) => `${path}: ${message}`).join(" ; ") || body.error || t("error")
      );
      setBusy(false);
    }
  };

  const save = (status: "draft" | "published" | "closed") =>
    saveOffers([
      {
        ...obtention,
        itemId: offerItemId,
        status,
        note: offer?.note ?? ""
      }
    ]);

  return (
    <Dialog open onOpenChange={(open) => (!open && !busy ? onClose() : undefined)}>
      <DialogContent className="max-h-[90vh] gap-5 overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {textIn(item.name, locale) || item.slug}
            <StatusBadge status={status} />
          </DialogTitle>
          <DialogDescription>
            {[
              t(`cosmetics-type-${item.slot ?? item.type}`),
              item.slug,
              `v${item.version}`,
              t("cosmetics-claims", { count: item.claims })
            ].join(", ")}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-6 sm:grid-cols-[12rem_minmax(0,1fr)]">
          <CosmeticImage item={item} className="aspect-[5/9] w-full rounded-[12px] ring-1 ring-foreground/10" />
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-medium text-foreground">{t("cosmetics-step-obtention")}</h3>
            {offer && offer.claims === 0 ? (
              <Field>
                <FieldLabel>{t("cosmetics-offer-item")}</FieldLabel>
                <Select
                  items={swappable.map((other) => ({
                    value: other.id,
                    label: textIn(other.name, locale) || other.slug
                  }))}
                  value={offerItemId}
                  onValueChange={(next) => next && setOfferItemId(next)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    <SelectGroup>
                      {swappable.map((other) => (
                        <SelectItem key={other.id} value={other.id}>
                          {textIn(other.name, locale) || other.slug}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            ) : null}
            <ObtentionFields value={obtention} decor={decor} lockedKey={offer !== undefined} onChange={(patch) => setObtention({ ...obtention, ...patch })} />
          </div>
        </div>
        <VariantsPanel
          item={item}
          onSaved={(notice) => {
            onSaved(notice);
            onClose();
          }}
        />
        <ItemEdit
          item={item}
          onSaved={(notice) => {
            onSaved(notice);
            onClose();
          }}
        />
        <DialogFooter>
          {error || reversed ? <span className="mr-auto self-center text-xs text-destructive">{error ?? t("cosmetics-dates-reversed")}</span> : null}
          {offer && offer.claims === 0 ? (
            <Button
              variant="ghost"
              disabled={busy}
              className="sm:mr-auto"
              onClick={() => void act(() => deleteOffer(offer.key), t("cosmetics-delete-confirm", { key: offer.key }))}
            >
              {t("cosmetics-remove-obtention")}
            </Button>
          ) : null}
          {published ? (
            <Button variant="outline" disabled={busy} onClick={() => void act(() => save("closed"), t("cosmetics-close-confirm"))}>
              {t("cosmetics-close")}
            </Button>
          ) : (
            <Button variant="outline" disabled={busy || !obtention.key || reversed || status === "retired"} onClick={() => void act(() => save("draft"))}>
              {t("cosmetics-save-draft")}
            </Button>
          )}
          <Button
            disabled={busy || !obtention.key || reversed || status === "retired"}
            onClick={() => void act(() => save("published"), published ? undefined : t("cosmetics-publish-confirm", { count: 1 }))}
          >
            {busy ? <Spinner /> : null}
            {published ? t("cosmetics-save") : t("cosmetics-publish")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};