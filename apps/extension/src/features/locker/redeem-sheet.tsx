import { useEffect, useState, type FormEvent } from "react";
import { RiCheckLine, RiDiscordFill } from "@remixicon/react";
import { formatRedeemCode, normalizeRedeemCode, REDEEM_CODE_MAX_LENGTH, REDEEM_CODE_MIN_LENGTH } from "@nowly/shared/redeem-codes";
import { AccountConnectButton } from "@/components/shared/account-connect-button";
import { PackagePreview } from "@/components/shared/package-preview";
import { useCosmetics } from "@/hooks/cosmetics-provider";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n, type MessageKey } from "@/hooks/i18n-provider";
import { sendMessage } from "@/lib/messages";
import type { RedeemOutcome } from "@/background/services/cosmetics";
import { textIn } from "@/shared/cosmetic-locker";
import { Button } from "@/ui/button";
import { Field } from "@/ui/field";
import { Input } from "@/ui/input";
import { Sheet } from "@/ui/sheet";

type Failure = Extract<
  RedeemOutcome,
  {
    ok: false;
  }
>["error"];

type Redeemed = Extract<
  RedeemOutcome,
  {
    ok: true;
  }
>["items"];

const FAILURE_KEYS: Record<Failure, MessageKey> = {
  INVALID_CODE: "locker.redeem.invalid",
  RATE_LIMITED: "locker.redeem.limit",
  UNAUTHORIZED: "locker.redeem.signIn",
  UNAVAILABLE: "locker.redeem.failed",
  NETWORK: "locker.redeem.failed",
  INVALID_PACKAGE: "locker.redeem.failed"
};

const formatTyped = (value: string): string =>
  formatRedeemCode(
    normalizeRedeemCode(value)
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, REDEEM_CODE_MAX_LENGTH)
  );

export const RedeemSheet = ({ open, onClose }: {
  open: boolean;
  onClose: () => void;
}) => {
  const { t, locale } = useI18n();
  const { state } = useExtensionState();
  const { packages } = useCosmetics();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [redeemed, setRedeemed] = useState<Redeemed | null>(null);
  const signedIn = state.account.signedIn && failure !== "UNAUTHORIZED";

  useEffect(() => {
    if (!open) return;

    setCode("");
    setFailure(null);
    setRedeemed(null);
  }, [open]);

  const submit = (event: FormEvent): void => {
    event.preventDefault();

    if (busy || normalizeRedeemCode(code).length < REDEEM_CODE_MIN_LENGTH) return;

    setBusy(true);
    setFailure(null);
    void sendMessage("COSMETIC_REDEEM", { code })
      .then((outcome) => {
        if (outcome.ok) setRedeemed(outcome.items);
        else setFailure(outcome.error);
      })
      .catch(() => setFailure("NETWORK"))
      .finally(() => setBusy(false));
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      hideTitle={!signedIn && !redeemed}
      title={t(redeemed ? "locker.redeem.successTitle" : "locker.redeem.title")}
      description={!signedIn && !redeemed ? undefined : t(redeemed ? "locker.redeem.successDescription" : "locker.redeem.description")}
      closeLabel={t("action.close")}
      footer={
        redeemed ? (
          <Button className="flex-1" onClick={onClose}>
            {t("locker.redeem.done")}
          </Button>
        ) : signedIn ? (
          <>
            <Button variant="secondary" className="flex-1" onClick={onClose}>
              {t("action.cancel")}
            </Button>
            <Button className="flex-1" type="submit" form="redeem-form" loading={busy} disabled={normalizeRedeemCode(code).length < REDEEM_CODE_MIN_LENGTH}>
              {t("locker.redeem.submit")}
            </Button>
          </>
        ) : undefined
      }
    >
      {redeemed ? (
        <ul className="grid grid-cols-2 gap-2">
          {redeemed.map(({ item, alreadyOwned }) => (
            <li key={item.slug} className="flex flex-col overflow-hidden rounded-lg border border-line bg-surface text-center">
              <span className="block h-24 w-full overflow-hidden">
                <PackagePreview pack={packages[item.slug]} className="size-full" />
              </span>
              <span className="flex flex-col gap-0.5 p-2">
                <span className="text-label-md font-medium text-ink">{textIn(item.name, locale)}</span>
                <span className="flex items-center justify-center gap-1 text-label-md text-muted">
                  {!alreadyOwned && <RiCheckLine aria-hidden className="size-3.5 text-primary" />}
                  {t(alreadyOwned ? "locker.redeem.owned" : "locker.redeem.added")}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : !signedIn ? (
        <div className="flex flex-col items-center gap-4 pb-2 text-center">
          <div className="flex size-14 items-center justify-center rounded-xl bg-hover">
            <RiDiscordFill className="size-7.5 text-muted" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="text-headline-sm font-medium text-ink">{t("locker.redeem.signInTitle")}</h2>
            <p className="text-body-sm text-muted">{t("locker.redeem.signIn")}</p>
          </div>
          <AccountConnectButton className="mt-2 w-full" icon={null} />
        </div>
      ) : (
        <form id="redeem-form" onSubmit={submit} className="flex flex-col gap-3">
          <Field label={t("locker.redeem.label")} invalid={failure !== null}>
            <Input
              autoFocus
              value={code}
              onChange={(event) => {
                setFailure(null);
                setCode(formatTyped(event.target.value));
              }}
              placeholder={t("locker.redeem.placeholder")}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              className="font-mono tracking-wider"
            />
          </Field>
          {failure && (
            <p role="alert" className="text-label-md text-danger">
              {t(FAILURE_KEYS[failure])}
            </p>
          )}
        </form>
      )}
    </Sheet>
  );
};