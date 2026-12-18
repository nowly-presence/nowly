import { useState } from "react";
import { AccountConnectButton } from "@/components/shared/account-connect-button";
import { useCosmetics } from "@/hooks/cosmetics-provider";
import { useI18n, type MessageKey } from "@/hooks/i18n-provider";
import { Button } from "@/ui/button";
import { Sheet } from "@/ui/sheet";

const BOOST_OFFER_KEYS = ["server-boost-theme", "server-boost-logo"];

type Outcome = "done" | "SIGN_IN_REQUIRED" | "CONDITION_NOT_MET" | "NETWORK";

const OUTCOME_KEYS: Record<Outcome, MessageKey> = {
  done: "locker.boost.done",
  SIGN_IN_REQUIRED: "locker.boost.signIn",
  CONDITION_NOT_MET: "locker.boost.condition",
  NETWORK: "locker.boost.offline"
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

    const error = failure.ok ? "NETWORK" : failure.error;
    setOutcome(error === "SIGN_IN_REQUIRED" || error === "UNAUTHORIZED" ? "SIGN_IN_REQUIRED" : error === "CONDITION_NOT_MET" ? "CONDITION_NOT_MET" : "NETWORK");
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