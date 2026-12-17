import { useState } from "react";
import { RiRefreshLine } from "@remixicon/react";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { sendMessage } from "@/lib/messages";
import { cn } from "@/ui/cn";
import { useToast } from "@/ui/toast";

export const PopupSyncButton = () => {
  const { state, patch } = useExtensionState();
  const { t } = useI18n();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  if (!state.account.signedIn) return null;

  const sync = async () => {
    setBusy(true);

    try {
      const next = await sendMessage("SYNC_ACCOUNT");
      patch({ account: next });
      if (next.signedIn && !next.error && !next.pendingChoice) toast(t("toast.synced"), "success");
      else toast(t("account.syncError"), "error");
    } catch {
      toast(t("error.generic"), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      data-cosmetic="button"
      disabled={busy}
      onClick={() => void sync()}
      aria-label={t("account.syncNow")}
      title={t("account.syncNow")}
      className="flex size-8 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-line-strong disabled:opacity-60"
    >
      <RiRefreshLine className={cn(busy && "animate-spin")} />
    </button>
  );
};