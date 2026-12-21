import { useState } from "react";
import { RiKey2Line, RiVipDiamondFill } from "@remixicon/react";
import type { CosmeticItem } from "@nowly/shared/cosmetic-offers";
import { BackHeader, ScreenBody, ScreenTitle } from "@/components/shared/screen";
import { BOOST_OFFER_KEYS, BoostSheet } from "@/features/locker/boost-sheet";
import { CosmeticInfoSheet } from "@/features/locker/cosmetic-info-sheet";
import { LockerCard } from "@/features/locker/card";
import { useCosmetics } from "@/hooks/cosmetics-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { textIn } from "@/shared/cosmetic-locker";
import { RedeemSheet } from "@/features/locker/redeem-sheet";
import { Button } from "@/ui/button";
import { Chip } from "@/ui/chip";
import { EmptyState } from "@/ui/empty-state";

const SLOTS = ["theme", "companion", "ambience", "style"] as const;

type Slot = (typeof SLOTS)[number];

const slotOf = (value: string | null): Slot => SLOTS.find((slot) => slot === value) ?? "style";

export const LockerView = ({ onBack }: {
  onBack?: () => void;
}) => {
  const { t, locale } = useI18n();
  const { owned, equipped, packages, variants, toggle, selectVariant, itemOf } = useCosmetics();
  const boostClaimed = BOOST_OFFER_KEYS.every((key) => itemOf(key));
  const [picked, setSlot] = useState<Slot>("theme");
  const [redeemOpen, setRedeemOpen] = useState(false);
  const [boostOpen, setBoostOpen] = useState(false);
  const [info, setInfo] = useState<CosmeticItem | null>(null);
  const items = owned.filter((item) => item.type === "cosmetic");
  const slots = SLOTS.filter((value) => items.some((item) => slotOf(item.slot) === value));

  const slot = slots.includes(picked) ? picked : slots[0];

  const actions = (
    <div className="flex items-center gap-1.5">
      {!boostClaimed && (
        <Button size="sm" variant="secondary" icon={<RiVipDiamondFill className="size-4" />} onClick={() => setBoostOpen(true)}>
          {t("locker.boost.title")}
        </Button>
      )}
      <Button size="sm" icon={<RiKey2Line className="size-4" />} onClick={() => setRedeemOpen(true)}>
        {t("locker.redeem.button")}
      </Button>
    </div>
  );

  return (
    <>
      {onBack && <BackHeader onBack={onBack} action={actions} />}
      <ScreenBody>
        <ScreenTitle title={t("locker.title")} subtitle={t("locker.subtitle")} action={onBack ? undefined : actions} />
        {items.length === 0 ? (
          <EmptyState title={t("locker.empty")} />
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5">
              {slots.map((value) => (
                <Chip key={value} active={value === slot} onClick={() => setSlot(value)}>
                  {t(`locker.slot.${value}`)}
                </Chip>
              ))}
            </div>
            <ul className="grid grid-cols-3 gap-2">
              {items
                .filter((item) => slotOf(item.slot) === slot)
                .map((item) => (
                  <li key={item.slug}>
                    <LockerCard
                      name={textIn(item.name, locale)}
                      rarity={item.rarity}
                      pack={packages[item.slug]}
                      active={equipped.includes(item.slug)}
                      variant={variants[item.slug]}
                      onToggle={() => toggle(item.slug)}
                      onVariant={(id) => selectVariant(item.slug, id)}
                      onDefaultVariant={() => variants[item.slug] && selectVariant(item.slug, variants[item.slug])}
                      onInfo={() => setInfo(item)}
                    />
                  </li>
                ))}
            </ul>
          </>
        )}
      </ScreenBody>
      <CosmeticInfoSheet
        item={info}
        pack={info ? packages[info.slug] : undefined}
        active={info ? equipped.includes(info.slug) : false}
        onClose={() => setInfo(null)}
        onToggle={() => info && toggle(info.slug)}
      />
      <RedeemSheet open={redeemOpen} onClose={() => setRedeemOpen(false)} />
      <BoostSheet open={boostOpen} onClose={() => setBoostOpen(false)} />
    </>
  );
};