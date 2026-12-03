"use client";

import { Frame } from "@/features/shell/components/frame";
import { PageHeader } from "@/features/shell/components/page-header";
import { fetchCosmeticItems, fetchOffers, patchCosmeticItem, saveOffers, type AdminCosmeticItem, type AdminOffer } from "@/features/staff/cosmetics/api";
import { CosmeticRow } from "@/features/staff/cosmetics/cosmetic-row";
import { CosmeticSheet } from "@/features/staff/cosmetics/cosmetic-sheet";
import { CreateWizard } from "@/features/staff/cosmetics/create-wizard";
import { DEFAULT_OFFER_TIME_ZONE, localDay, itemStatus } from "@nowly/shared/cosmetic-offers";
import { Button, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@nowly/ui";
import { RiAddLine } from "@nowly/ui/icons";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";

const FILTERS = ["all", "draft", "scheduled", "public", "ended", "retired"] as const;

type Filter = (typeof FILTERS)[number];

const isTestKey = (offer: AdminOffer) => offer.key.startsWith("test-");

export const CosmeticsPage = () => {
  const t = useTranslations("staff");
  const [items, setItems] = useState<AdminCosmeticItem[] | null>(null);
  const [offers, setOffers] = useState<AdminOffer[]>([]);
  const [storage, setStorage] = useState(true);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState<AdminCosmeticItem | null>(null);

  const load = useCallback(() => {
    Promise.all([
      fetchCosmeticItems(),
      fetchOffers()
    ])
      .then(([itemList, offerList]) => {
        setItems(itemList.items);
        setStorage(itemList.storage);
        setOffers(offerList);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);

  useEffect(load, [load]);

  const run = (action: Promise<unknown>, done: string) => {
    setNotice(null);
    action
      .then(() => {
        setNotice(done);
        load();
      })
      .catch(() => setFailed(true));
  };

  const now = new Date();
  const offerOf = (item: AdminCosmeticItem) => offers.find((offer) => offer.itemId === item.id && !isTestKey(offer));
  const rows = (items ?? []).map((item) => ({
    item,
    status: itemStatus(item.id, item.retiredAt !== null, offers, now),
    offer: offerOf(item)
  }));
  const shown = rows.filter(({ status }) => filter === "all" || status === filter);
  const filters = FILTERS.map((value) => ({
    value,
    label: t(`cosmetics-filter-${value}`)
  }));

  const test = (item: AdminCosmeticItem) =>
    saveOffers([
      {
        key: `test-${item.slug}`,
        kind: "gift",
        status: "published",
        itemId: item.id,
        opensOn: localDay(now),
        closesOn: null,
        timeZone: DEFAULT_OFFER_TIME_ZONE,
        conditions: [{ type: "staff" }],
        title: { en: item.name.en ?? item.slug },
        note: "preview"
      }
    ]);

  return (
    <>
      <PageHeader title={t("cosmetics-title")} description={t("cosmetics-description")}>
        <Button disabled={!storage} onClick={() => setCreating(true)}>
          <RiAddLine />
          {t("cosmetics-create")}
        </Button>
      </PageHeader>
      <div className="flex flex-col gap-4">
        {failed ? <p className="text-sm text-destructive">{t("error")}</p> : null}
        {!storage ? <p className="text-sm text-destructive">{t("cosmetics-no-storage")}</p> : null}
        {notice ? <p className="text-sm text-muted-foreground">{notice}</p> : null}
        {!items && !failed ? <p className="text-sm text-muted-foreground">{t("loading")}</p> : null}
        {items ? (
          <Frame
            title={t("cosmetics-items-title", { count: shown.length })}
            description={t("cosmetics-items-description")}
            padded={false}
            action={
              <Select items={filters} value={filter} onValueChange={(next) => next && setFilter(next as Filter)}>
                <SelectTrigger size="sm" className="min-w-44" aria-label={t("cosmetics-filter-label")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end" alignItemWithTrigger={false}>
                  <SelectGroup>
                    {filters.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            }
          >
            {shown.length === 0 ? <p className="p-4 text-sm text-muted-foreground">{t("cosmetics-items-empty")}</p> : null}
            {shown.map(({ item, status, offer }) => (
              <CosmeticRow
                key={item.id}
                item={item}
                status={status}
                offer={offer}
                onOpen={() => setOpen(item)}
                onTest={() => run(test(item), t("cosmetics-test-ready"))}
                onRetire={() => {
                  if (status === "retired" || window.confirm(t("cosmetics-retire-confirm"))) run(
                    patchCosmeticItem(item.id, { retired: status !== "retired" }),
                    t("cosmetics-saved")
                  );
                }}
              />
            ))}
          </Frame>
        ) : null}
      </div>
      {creating ? <CreateWizard onClose={() => setCreating(false)} onCreated={load} /> : null}
      {open ? (
        <CosmeticSheet
          key={open.id}
          item={open}
          items={items ?? []}
          status={itemStatus(open.id, open.retiredAt !== null, offers, now)}
          offer={offerOf(open)}
          onClose={() => setOpen(null)}
          onSaved={(message) => {
            if (message) setNotice(message);
            load();
          }}
        />
      ) : null}
    </>
  );
};