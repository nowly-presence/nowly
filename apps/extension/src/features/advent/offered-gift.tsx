import { useState } from "react";
import type { CosmeticItem } from "@nowly/shared/cosmetic-offers";
import { AccountConnectButton } from "@/components/shared/account-connect-button";
import { GiftReveal } from "@/features/advent/gift-reveal";
import { useCosmetics } from "@/hooks/cosmetics-provider";
import { useFeatureReveals } from "@/hooks/feature-reveal-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { textIn } from "@/shared/cosmetic-locker";
import { Button } from "@/ui/button";
import { Sheet } from "@/ui/sheet";

type Problem = "SIGN_IN_REQUIRED" | "CONDITION_NOT_MET" | "NETWORK";

export const OfferedGift = () => {
  const { t, locale } = useI18n();
  const { gifts, opened, seen, equipped, packages, claim, toggle, markSeen } = useCosmetics();
  const { activeId } = useFeatureReveals();
  const [item, setItem] = useState<CosmeticItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const gift = gifts.find(({ key }) => !opened.has(key) && !seen.includes(key));
  const [shown, setShown] = useState<string | null>(null);
  const key = item ? shown : (gift?.key ?? null);

  if (!key || activeId !== null) return null;

  const close = () => {
    markSeen(key);
    setItem(null);
    setShown(null);
    setProblem(null);
  };

  const open = async () => {
    setBusy(true);
    setProblem(null);
    const result = await claim(key);
    setBusy(false);

    if (result.ok) {
      setShown(key);
      setItem(result.item);
    } else setProblem(result.error === "SIGN_IN_REQUIRED" || result.error === "CONDITION_NOT_MET" ? result.error : "NETWORK");
  };

  const pack = item ? packages[item.slug] : undefined;

  return (
    <Sheet
      open
      onClose={close}
      title={item ? t("advent.reward") : gift ? textIn(gift.title, locale) || t("gift.title") : t("gift.title")}
      closeLabel={t("action.close")}
      footer={
        item ? (
          <Button
            className="flex-1"
            disabled={!pack}
            onClick={() => {
              if (!equipped.includes(item.slug)) toggle(item.slug);

              close();
            }}
          >
            {t("locker.equip")}
          </Button>
        ) : problem === "SIGN_IN_REQUIRED" ? (
          <AccountConnectButton className="flex-1" />
        ) : (
          <Button className="flex-1" disabled={busy} onClick={() => void open()}>
            {t("gift.open")}
          </Button>
        )
      }
    >
      {item ? (
        <GiftReveal item={item} pack={pack} />
      ) : (
        <p className="text-body-sm text-muted">
          {t(
            problem === "SIGN_IN_REQUIRED"
              ? "advent.sign-in"
              : problem === "CONDITION_NOT_MET"
                ? "advent.condition"
                : problem === "NETWORK"
                  ? "advent.offline"
                  : "gift.hint"
          )}
        </p>
      )}
    </Sheet>
  );
};