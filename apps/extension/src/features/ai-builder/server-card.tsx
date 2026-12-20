import { RiCloudLine, RiComputerLine } from "@remixicon/react";
import { AccountConnectButton } from "@/components/shared/account-connect-button";
import { PowerCard, type PowerState } from "@/components/shared/power-card";
import { useExtensionState } from "@/hooks/extension-state-provider";
import { useI18n } from "@/hooks/i18n-provider";
import { openUrlOnce } from "@/shared/browser-links";
import { aiSession, useAiSession, type AiHostState, type AiMode } from "@/features/ai-builder/session";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";
import { Segmented } from "@/ui/segmented";

const developerPageUrl = () => chrome.runtime.getURL("sidepanel/index.html?developer=1");

const STATES: Record<AiHostState, PowerState> = {
  unsupported: "off",
  ready: "off",
  waiting: "pending",
  authorize: "pending",
  live: "on"
};

const STATUS_KEYS = {
  unsupported: "ai.bar.unsupported",
  ready: "ai.card.statusOff",
  waiting: "ai.card.statusWaiting",
  authorize: "ai.card.statusWaiting",
  live: "ai.card.statusLive"
} as const satisfies Record<AiHostState, string>;

const STATUS_TONES: Record<PowerState, string> = {
  off: "text-muted",
  pending: "text-primary",
  on: "text-success"
};

const open = () => void openUrlOnce(developerPageUrl());

const InfoRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-2 text-label-md">
    <dt className="text-muted">{label}</dt>
    <dd className="min-w-0 truncate text-right font-medium text-ink">{children}</dd>
  </div>
);

export const ServerCard = () => {
  const { t } = useI18n();
  const { host, client, mode, error } = useAiSession();
  const { state } = useExtensionState();
  const power = STATES[host];
  const needsAccount = mode === "cloud" && host === "ready" && !state.account.signedIn;
  const running = power !== "off";
  const start = () => {
    aiSession.start();
    open();
  };

  return (
    <PowerCard
      state={power}
      onPower={running ? aiSession.stop : needsAccount ? undefined : start}
      powerLabel={t(running ? "ai.bar.stop" : "ai.bar.start")}
      footer={
        <div className="flex items-center justify-between gap-2">
          <p className="flex min-w-0 items-center gap-2 text-label-sm text-muted">
            {mode === "local" && <Badge>{t("ai.mode.localBadge")}</Badge>}
            {t(mode === "cloud" ? "ai.mode.cloudPrivacy" : "ai.mode.localPrivacy")}
          </p>
          <Segmented<AiMode>
            label={t("ai.mode.title")}
            value={mode}
            disabled={running}
            onChange={aiSession.setMode}
            size="sm"
            options={[
              {
                value: "cloud",
                label: t("ai.mode.cloud"),
                icon: <RiCloudLine className="size-3" />
              },
              {
                value: "local",
                label: t("ai.mode.local"),
                icon: <RiComputerLine className="size-3" />
              }
            ]}
          />
        </div>
      }
    >
      <dl className="flex flex-col gap-2">
        <InfoRow label={t("ai.card.client")}>{client && running ? client : <span className="font-normal text-muted">{t("ai.card.none")}</span>}</InfoRow>
        <InfoRow label={t("ai.card.status")}>
          <span className={cn(STATUS_TONES[power])}>{t(STATUS_KEYS[host])}</span>
        </InfoRow>
        <InfoRow label={t("ai.mode.title")}>{t(mode === "cloud" ? "ai.mode.cloud" : "ai.mode.local")}</InfoRow>
      </dl>
      {(needsAccount || error) && host === "ready" && <p className="text-label-sm text-muted">{t(needsAccount ? "ai.bar.signInNeeded" : "ai.bar.error")}</p>}
      <div className="flex gap-2">
        {running && (
          <Button size="sm" className="flex-1" onClick={open}>
            {t("ai.bar.open")}
          </Button>
        )}
        {host === "unsupported" && (
          <Button size="sm" className="flex-1">
            {t("ai.bar.update")}
          </Button>
        )}
        {needsAccount && <AccountConnectButton className="h-8 flex-1">{t("ai.bar.signIn")}</AccountConnectButton>}
      </div>
    </PowerCard>
  );
};