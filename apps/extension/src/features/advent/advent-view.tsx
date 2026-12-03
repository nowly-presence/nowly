import { useState } from "react";
import { adventKey, type CosmeticItem } from "@nowly/shared/cosmetic-offers";
import { AccountConnectButton } from "@/components/shared/account-connect-button";
import { ScreenBody, ScreenTitle } from "@/components/shared/screen";
import { VariantSwatches } from "@/components/shared/variant-swatches";
import { CALENDAR_COLUMNS, CALENDAR_ROWS, DOORS, paperOfDay } from "@/features/advent/calendar-layout";
import { Door, type DoorState } from "@/features/advent/door";
import { GiftReveal } from "@/features/advent/gift-reveal";
import { useDoorStates } from "@/features/advent/use-door-states";
import { useCosmetics } from "@/hooks/cosmetics-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { useNav } from "@/hooks/navigation-provider";
import { useSeason } from "@/hooks/season-provider";
import { textIn } from "@/shared/cosmetic-locker";
import { Button } from "@/ui/button";
import { Sheet } from "@/ui/sheet";

type Revealed = {
  item: CosmeticItem;
  day: number;
};
type Problem = "SIGN_IN_REQUIRED" | "CONDITION_NOT_MET" | "NETWORK";

export const AdventView = () => {
  const { t, locale } = useI18n();
  const { push } = useNav();
  const { today } = useSeason();
  const { opened, equipped, variants, itemOf, packages, claim, toggle, selectVariant } = useCosmetics();
  const year = today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear();
  const keys = DOORS.map(({ day }) => adventKey(year, day));

  const { states, offline, refresh } = useDoorStates(keys, today);
  const [opening, setOpening] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Revealed | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const close = () => setRevealed(null);

  const stateOf = (key: string): DoorState => {
    if (opened.has(key)) return "opened";
    if (opening === key) return "opening";

    return states[key] === "open" ? "ready" : "locked";
  };

  const openDoor = async (key: string, day: number) => {
    setOpening(key);
    setProblem(null);
    const result = await claim(key);
    setOpening(null);

    if (result.ok) {
      setRevealed({
        item: result.item,
        day
      });
      return;
    }

    if (result.error === "NOT_OPEN" || result.error === "UNKNOWN_OFFER") void refresh();
    else setProblem(result.error === "SIGN_IN_REQUIRED" || result.error === "CONDITION_NOT_MET" ? result.error : "NETWORK");
  };

  const revealedPack = revealed ? packages[revealed.item.slug] : undefined;

  return (
    <ScreenBody fill>
      <ScreenTitle
        title={t("advent.title")}
        subtitle={t("advent.subtitle", {
          count: keys.filter((key) => opened.has(key)).length,
          total: keys.length
        })}
        action={
          <Button size="sm" variant="secondary" onClick={() => push({ name: "locker" })}>
            {t("locker.title")}
          </Button>
        }
      />
      {(offline || problem) && (
        <div role="status" className="flex flex-col gap-2 rounded-md bg-surface p-3 text-body-sm text-muted">
          <p>{t(problem === "SIGN_IN_REQUIRED" ? "advent.sign-in" : problem === "CONDITION_NOT_MET" ? "advent.condition" : "advent.offline")}</p>
          {problem === "SIGN_IN_REQUIRED" && <AccountConnectButton />}
        </div>
      )}
      <div
        data-cosmetic="calendar"
        className="grid min-h-0 flex-1 gap-1.5"
        style={{
          gridTemplateColumns: `repeat(${CALENDAR_COLUMNS}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${CALENDAR_ROWS}, minmax(0, 1fr))`
        }}
      >
        {DOORS.map((door) => {
          const key = adventKey(year, door.day);
          const state = stateOf(key);
          const item = itemOf(key);

          return (
            <Door
              key={key}
              door={door}
              state={state}
              pack={item ? packages[item.slug] : undefined}
              label={
                state === "opened" && item
                  ? textIn(item.name, locale)
                  : t(state === "locked" ? "advent.locked" : "advent.open", { day: door.day })
              }
              onClick={() => void openDoor(key, door.day)}
            />
          );
        })}
      </div>
      <Sheet
        open={revealed !== null}
        onClose={close}
        title={t("advent.reward")}
        closeLabel={t("action.close")}
        footer={
          revealed && (
            <>
              <Button
                className="flex-1"
                variant="secondary"
                onClick={() => {
                  close();
                  push({ name: "locker" });
                }}
              >
                {t("locker.title")}
              </Button>
              <Button className="flex-1" disabled={!revealedPack} onClick={() => toggle(revealed.item.slug)}>
                {t(equipped.includes(revealed.item.slug) ? "locker.unequip" : "locker.equip")}
              </Button>
            </>
          )
        }
      >
        {revealed && <GiftReveal key={revealed.item.id} item={revealed.item} pack={revealedPack} skin={paperOfDay(revealed.day)} />}
        {revealed && (
          <VariantSwatches
            className="mt-3"
            variants={revealedPack?.manifest.variants ?? []}
            selected={variants[revealed.item.slug]}
            onSelect={(id) => selectVariant(revealed.item.slug, id)}
          />
        )}
      </Sheet>
    </ScreenBody>
  );
};