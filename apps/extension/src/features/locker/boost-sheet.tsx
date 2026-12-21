import { useState } from "react";
import { AccountConnectButton } from "@/components/shared/account-connect-button";
import { useCosmetics } from "@/hooks/cosmetics-provider";
import { useI18n, type MessageKey } from "@/hooks/i18n-provider";
import { Button } from "@/ui/button";
import { Sheet } from "@/ui/sheet";

export const BOOST_OFFER_KEYS = ["server-boost-theme", "server-boost-logo"];

type Outcome = "done" | "SIGN_IN_REQUIRED" | "CONDITION_NOT_MET" | "UNAVAILABLE" | "FAILED" | "NETWORK";

const OUTCOME_KEYS: Record<Outcome, MessageKey> = {
  done: "locker.boost.done",
  SIGN_IN_REQUIRED: "locker.boost.signIn",
  CONDITION_NOT_MET: "locker.boost.condition",
  UNAVAILABLE: "locker.boost.unavailable",
  FAILED: "locker.boost.failed",
  NETWORK: "locker.boost.offline"
};

const outcomeOf = (error: string): Outcome => {
  if (error === "SIGN_IN_REQUIRED" || error === "UNAUTHORIZED") return "SIGN_IN_REQUIRED";

  if (error === "CONDITION_NOT_MET") return "CONDITION_NOT_MET";

  if (error === "UNKNOWN_OFFER" || error === "NOT_OPEN" || error === "RETIRED") return "UNAVAILABLE";

  return error === "NETWORK" ? "NETWORK" : "FAILED";
};

export const BoostSheet = ({ open, onClose }: {
  open: boolean;
  onClose: () => void;
}) => {
  const { t } = useI18n();
  const { claim } = useCosmetics();
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const close = () => {
    setOutcome(null);
    onClose();
  };

  const submit = async () => {
    setBusy(true);
    const results = await Promise.all(BOOST_OFFER_KEYS.map((key) => claim(key)));
    setBusy(false);

    const failure = results.find((result) => !result.ok);

    if (!failure) return setOutcome("done");

    setOutcome(failure.ok ? "FAILED" : outcomeOf(failure.error));
  };

  return (
    <Sheet
      open={open}
      onClose={close}
      title={t("locker.boost.title")}
      closeLabel={t("action.close")}
      footer={
        outcome === "SIGN_IN_REQUIRED" ? (
          <AccountConnectButton className="flex-1" />
        ) : outcome === "done" ? (
          <Button className="flex-1" onClick={close}>
            {t("action.close")}
          </Button>
        ) : (
          <Button className="flex-1" disabled={busy} onClick={() => void submit()}>
            {t("locker.boost.claim")}
          </Button>
        )
      }
    >
      <p className="text-body-sm text-muted">{t(outcome ? OUTCOME_KEYS[outcome] : "locker.boost.hint")}</p>
    </Sheet>
  );
};