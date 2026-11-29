"use client";

import { fetchCosmeticPackage, type AdminCosmeticItem, type AdminOffer } from "@/features/staff/cosmetics/api";
import type { ItemStatus } from "@nowly/shared/cosmetic-offers";
import { Badge, Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@nowly/ui";
import { RiArchiveLine, RiEditLine, RiFlaskLine, RiInboxUnarchiveLine, RiMoreLine } from "@nowly/ui/icons";
import { cn } from "@nowly/ui/utils";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

const previews = new Map<string, Promise<string | null>>();

const previewOf = (item: AdminCosmeticItem): Promise<string | null> => {
  const key = `${item.id}:${item.version}`;
  const known =
    previews.get(key) ??
    fetchCosmeticPackage(item.id)
      .then((pack) => pack.files["preview.png"] ?? null)
      .catch(() => null);
  previews.set(key, known);
  return known;
};

export const textIn = (texts: Record<string, string>, locale: string) => texts[locale.split("-")[0]] ?? texts[locale] ?? texts.en ?? "";

export const CosmeticImage = ({ item, className }: {
  item: AdminCosmeticItem;
  className?: string;
}) => {
  const [image, setImage] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void previewOf(item).then((value) => alive && setImage(value));
    return () => {
      alive = false;
    };
  }, [item]);

  return image ? (
    <img alt="" src={image} className={cn("bg-foreground/6 object-cover object-top", className)} />
  ) : (
    <span aria-hidden className={cn("block bg-foreground/6", className)} />
  );
};

const STATUS_VARIANT: Record<ItemStatus, "default" | "secondary" | "destructive" | "outline"> = {
  draft: "outline",
  scheduled: "secondary",
  public: "default",
  ended: "outline",
  retired: "destructive"
};

export const StatusBadge = ({ status }: {
  status: ItemStatus;
}) => {
  const t = useTranslations("staff");
  return (
    <Badge variant={STATUS_VARIANT[status]}>
      {t(`cosmetics-item-${status}`)}
    </Badge>
  );
};

export const obtentionText = (offer: AdminOffer | undefined, t: ReturnType<typeof useTranslations>) => {
  if (!offer) return t("cosmetics-item-no-key");

  const dates = offer.closesOn
    ? t("cosmetics-dates", {
        from: offer.opensOn,
        to: offer.closesOn
      })
    : t("cosmetics-dates-open", { from: offer.opensOn });
  return `${t(`cosmetics-kind-${offer.kind}`)}, ${dates}`;
};

export const CosmeticRow = ({ item, status, offer, onOpen, onTest, onRetire }: {
  item: AdminCosmeticItem;
  status: ItemStatus;
  offer: AdminOffer | undefined;
  onOpen: () => void;
  onTest: () => void;
  onRetire: () => void;
}) => {
  const t = useTranslations("staff");
  const locale = useLocale();
  const retired = status === "retired";

  return (
    <div className="flex items-center gap-3 px-4 py-2.5">
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <CosmeticImage item={item} className="h-14 w-10 shrink-0 rounded-[8px]" />
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
            <span className="truncate">{textIn(item.name, locale) || item.slug}</span>
            <StatusBadge status={status} />
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {t(`cosmetics-type-${item.slot ?? item.type}`)}, {obtentionText(offer, t)}
          </span>
        </span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" aria-label={t("cosmetics-actions")} />}>
          <RiMoreLine className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-52">
          <DropdownMenuItem onClick={onOpen}>
            <RiEditLine />
            {t("cosmetics-open")}
          </DropdownMenuItem>
          {!retired ? (
            <DropdownMenuItem onClick={onTest}>
              <RiFlaskLine />
              {t("cosmetics-test")}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant={retired ? "default" : "destructive"} onClick={onRetire}>
            {retired ? <RiInboxUnarchiveLine /> : <RiArchiveLine />}
            {retired ? t("cosmetics-restore") : t("cosmetics-retire")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};